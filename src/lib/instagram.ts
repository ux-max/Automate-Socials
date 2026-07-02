import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fetchWithRetry } from './retry';

interface PublishResult {
  success: boolean;
  externalPostId?: string;
  error?: string;
}

/**
 * Helper to save base64 data url to public/temp-uploads and return the public URL.
 */
function saveBase64MediaLocally(dataUrl: string, filesToCleanup: string[]): string {
  if (!dataUrl.startsWith('data:')) {
    return dataUrl;
  }

  const match = dataUrl.match(/^data:((image|video)\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid base64 media format.');
  }

  const mimeType = match[1];
  const base64Data = match[3];
  const buffer = Buffer.from(base64Data, 'base64');

  let extension = 'jpg';
  if (mimeType.includes('png')) extension = 'png';
  else if (mimeType.includes('gif')) extension = 'gif';
  else if (mimeType.includes('mp4')) extension = 'mp4';
  else if (mimeType.includes('quicktime') || mimeType.includes('mov')) extension = 'mov';

  const filename = `media_${crypto.randomUUID()}.${extension}`;
  const tempDir = path.join(process.cwd(), 'public', 'temp-uploads');
  
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const filePath = path.join(tempDir, filename);
  fs.writeFileSync(filePath, buffer);
  
  filesToCleanup.push(filePath);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  return `${appUrl.replace(/\/$/, '')}/temp-uploads/${filename}`;
}

/**
 * Helper to poll Meta's video container processing status until it is FINISHED.
 */
async function pollContainerStatus(baseUrl: string, accessToken: string, containerId: string): Promise<boolean> {
  const maxRetries = 20; // 20 * 5s = 100 seconds
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetchWithRetry(
        `${baseUrl}/${containerId}?fields=status_code,failure_reason&access_token=${accessToken}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.status_code === 'FINISHED') {
          return true;
        }
        if (data.status_code === 'ERROR') {
          throw new Error(`Meta video processing failed: ${data.failure_reason || 'Unknown error'}`);
        }
      }
    } catch (e: any) {
      console.warn(`[Instagram Poll] Warning on check: ${e.message}`);
    }
    // Wait 5 seconds
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error('Meta video processing timed out (took longer than 100 seconds).');
}

/**
 * Publishes content to Instagram Business Account via the Graph API.
 * 
 * Supports:
 * - Single image posts
 * - Single video posts / Reels
 * - Multi-image Carousel posts
 * - Stories (Image/Video)
 */
export async function publishToInstagram(
  accessToken: string,
  igUserId: string,
  text: string,
  mediaUrls?: string[],
  instagramType: 'post' | 'reel' | 'story' = 'post'
): Promise<PublishResult> {
  const filesToCleanup: string[] = [];
  try {
    // 1. Developer Bypass Mode
    if (accessToken === 'mock_bypass_token_abc123') {
      console.log(`[Instagram Publish] [Bypass Mode] Publishing ${instagramType} to mock channel ${igUserId}`);
      await new Promise((resolve) => setTimeout(resolve, 800)); // Simulate API lag
      return {
        success: true,
        externalPostId: `ig_mock_post_${Date.now()}`,
      };
    }

    if (!mediaUrls || mediaUrls.length === 0) {
      return {
        success: false,
        error: 'Instagram requires at least one image or video to publish.',
      };
    }

    // Determine Graph API base URL depending on token prefix
    const isIgToken = accessToken.startsWith('IGA') || accessToken.startsWith('IGQ');
    const baseUrl = isIgToken ? 'https://graph.instagram.com/v19.0' : 'https://graph.facebook.com/v19.0';

    // Map base64 URLs to temporary local public URLs
    const localMediaUrls = mediaUrls.map(url => saveBase64MediaLocally(url, filesToCleanup));

    const firstMediaUrl = localMediaUrls[0];
    const isVideo = firstMediaUrl.match(/\.(mp4|mov|avi|wmv|mkv|3gp)(\?|$)/i) !== null;

    let containerId = '';

    // 2. Publish Story
    if (instagramType === 'story') {
      const containerRes = await fetchWithRetry(
        `${baseUrl}/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'STORIES',
            [isVideo ? 'video_url' : 'image_url']: firstMediaUrl,
            access_token: accessToken,
          }),
        }
      );

      if (!containerRes.ok) {
        const errText = await containerRes.text();
        throw new Error(`Failed to create Story container: ${containerRes.status} - ${errText}`);
      }

      const containerData = await containerRes.json();
      containerId = containerData.id;

      if (isVideo) {
        // Wait for video processing
        await pollContainerStatus(baseUrl, accessToken, containerId);
      }
    }
    // 3. Publish Reel / Video
    else if (instagramType === 'reel' || (isVideo && instagramType === 'post')) {
      if (!isVideo) {
        throw new Error('Reels or video posts require a valid video URL (e.g. .mp4).');
      }

      const containerRes = await fetchWithRetry(
        `${baseUrl}/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'REELS',
            video_url: firstMediaUrl,
            caption: text,
            share_to_feed: true,
            access_token: accessToken,
          }),
        }
      );

      if (!containerRes.ok) {
        const errText = await containerRes.text();
        throw new Error(`Failed to create Reels container: ${containerRes.status} - ${errText}`);
      }

      const containerData = await containerRes.json();
      containerId = containerData.id;

      // Reels MUST poll until FINISHED before we publish
      await pollContainerStatus(baseUrl, accessToken, containerId);
    }
    // 4. Carousel Post (Multiple Media items)
    else if (localMediaUrls.length > 1) {
      const itemContainerIds: string[] = [];

      // Create item container for each image/video
      for (const url of localMediaUrls) {
        const itemIsVideo = url.match(/\.(mp4|mov|avi|wmv|mkv|3gp)(\?|$)/i) !== null;
        const itemRes = await fetchWithRetry(
          `${baseUrl}/${igUserId}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              [itemIsVideo ? 'video_url' : 'image_url']: url,
              is_carousel_item: true,
              access_token: accessToken,
            }),
          }
        );

        if (!itemRes.ok) {
          const errText = await itemRes.text();
          throw new Error(`Failed to create carousel item container: ${itemRes.status} - ${errText}`);
        }

        const itemData = await itemRes.json();
        
        if (itemIsVideo) {
          await pollContainerStatus(baseUrl, accessToken, itemData.id);
        }

        itemContainerIds.push(itemData.id);
      }

      // Create Carousel container linking all items
      const carouselRes = await fetchWithRetry(
        `${baseUrl}/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'CAROUSEL',
            children: itemContainerIds,
            caption: text,
            access_token: accessToken,
          }),
        }
      );

      if (!carouselRes.ok) {
        const errText = await carouselRes.text();
        throw new Error(`Failed to create Carousel container: ${carouselRes.status} - ${errText}`);
      }

      const carouselData = await carouselRes.json();
      containerId = carouselData.id;
    }
    // 5. Single Image Post
    else {
      const containerRes = await fetchWithRetry(
        `${baseUrl}/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: firstMediaUrl,
            caption: text,
            access_token: accessToken,
          }),
        }
      );

      if (!containerRes.ok) {
        const errText = await containerRes.text();
        throw new Error(`Failed to create Image container: ${containerRes.status} - ${errText}`);
      }

      const containerData = await containerRes.json();
      containerId = containerData.id;
    }

    // 6. Publish the finalized container
    const publishRes = await fetchWithRetry(
      `${baseUrl}/${igUserId}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: containerId,
          access_token: accessToken,
        }),
      }
    );

    if (!publishRes.ok) {
      const errText = await publishRes.text();
      throw new Error(`Failed to publish media: ${publishRes.status} - ${errText}`);
    }

    const publishData = await publishRes.json();

    return {
      success: true,
      externalPostId: publishData.id,
    };
  } catch (err: any) {
    const errMsg = `[publishToInstagram] Error: ${err.message}`;
    console.error(errMsg);
    try {
      fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
    } catch (e) {}
    return {
      success: false,
      error: err.message,
    };
  } finally {
    // Cleanup temporary files
    for (const filePath of filesToCleanup) {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        console.warn(`[Instagram Publish] Failed to clean up temp file ${filePath}:`, e);
      }
    }
  }
}
