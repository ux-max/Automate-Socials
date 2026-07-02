import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fetchWithRetry } from './retry';

interface PublishResult {
  success: boolean;
  externalPostId?: string;
  error?: string;
}

function logError(message: string) {
  console.error(message);
  try {
    fs.appendFileSync('facebook_api_error.log', `${new Date().toISOString()} - ${message}\n`);
  } catch (e) {}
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
 * Helper to convert base64 data url directly to a Blob in memory.
 */
function base64ToBlob(dataUrl: string): { blob: Blob; mimeType: string; extension: string } {
  const match = dataUrl.match(/^data:([a-zA-Z0-9+\/.-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid base64 data URI.');
  }
  const mimeType = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  
  let extension = 'jpg';
  if (mimeType.includes('png')) extension = 'png';
  else if (mimeType.includes('gif')) extension = 'gif';
  
  const blob = new Blob([buffer], { type: mimeType });
  return { blob, mimeType, extension };
}

export async function publishToFacebookPage(
  pageId: string,
  accessToken: string,
  text: string,
  mediaUrls?: string[],
  postType: 'post' | 'reel' | 'story' = 'post'
): Promise<PublishResult> {
  const filesToCleanup: string[] = [];
  try {
    const localMediaUrls = mediaUrls ? mediaUrls.map(url => saveBase64MediaLocally(url, filesToCleanup)) : [];
    const hasMedia = localMediaUrls.length > 0;
    const firstMedia = hasMedia ? localMediaUrls[0] : null;

    if (postType === 'reel' && firstMedia) {
      // Initialize Reel upload
      const initUrl = `https://graph.facebook.com/v20.0/${pageId}/video_reels`;
      const initRes = await fetchWithRetry(initUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          upload_phase: 'start',
          file_url: firstMedia, // Passing file_url instead of binary for server-to-server
        }),
      });

      if (!initRes.ok) throw new Error(await initRes.text());
      const initData = await initRes.json();
      const videoId = initData.video_id;

      // Facebook handles pulling the URL automatically if provided. We can just publish it.
      const publishUrl = `https://graph.facebook.com/v20.0/${pageId}/video_reels`;
      const publishRes = await fetchWithRetry(publishUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          video_id: videoId,
          upload_phase: 'finish',
          video_state: 'PUBLISHED',
          description: text,
        }),
      });

      if (!publishRes.ok) throw new Error(await publishRes.text());
      return { success: true, externalPostId: videoId };
    }

    if (postType === 'story' && mediaUrls && mediaUrls.length > 0) {
      const rawMediaUrl = mediaUrls[0];
      const isVideo = rawMediaUrl.includes('.mp4') || rawMediaUrl.includes('.mov') || rawMediaUrl.startsWith('data:video/');
      
      if (isVideo) {
        throw new Error('Video stories are not currently supported for Facebook Stories API due to multi-phase upload container requirements.');
      }

      // Photo Story Flow (2-step upload)
      let photoId = '';
      
      if (rawMediaUrl.startsWith('data:')) {
        // Step 1: Upload raw base64 photo via multipart/form-data with published=false
        const { blob, extension } = base64ToBlob(rawMediaUrl);
        const formData = new FormData();
        formData.append('access_token', accessToken);
        formData.append('source', blob, `story.${extension}`);
        formData.append('published', 'false');

        const uploadRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error(`Failed to upload story photo: ${await uploadRes.text()}`);
        }
        const uploadData = await uploadRes.json();
        photoId = uploadData.id;
      } else {
        // Step 1: Upload photo URL with published=false
        const uploadRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_token: accessToken,
            url: rawMediaUrl,
            published: false,
          }),
        });

        if (!uploadRes.ok) {
          throw new Error(`Failed to upload story photo: ${await uploadRes.text()}`);
        }
        const uploadData = await uploadRes.json();
        photoId = uploadData.id;
      }

      // Step 2: Publish the uploaded photo as a story
      const storyRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photo_stories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          photo_id: photoId,
        }),
      });

      if (!storyRes.ok) {
        throw new Error(`Failed to publish photo story: ${await storyRes.text()}`);
      }
      const storyData = await storyRes.json();
      return { success: true, externalPostId: storyData.post_id || storyData.id };
    }

    // Standard Posts
    if (hasMedia) {
      // Check if any of the media URLs is a video
      const hasVideo = mediaUrls?.some(url => {
        if (url.startsWith('data:')) {
          return url.startsWith('data:video/');
        }
        return url.match(/\.(mp4|mov|avi|wmv|mkv|3gp)(\?|$)/i) !== null;
      });

      if (hasVideo) {
        // Single Video Post (fallback to local files on disk)
        const videoRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/videos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_token: accessToken,
            file_url: firstMedia,
            description: text,
          }),
        });

        if (!videoRes.ok) throw new Error(await videoRes.text());
        const videoData = await videoRes.json();
        return { success: true, externalPostId: videoData.post_id || videoData.id };
      } else {
        // Photo Posts (Single or Multi-photo)
        // We use raw mediaUrls here to detect base64 and do direct in-memory upload!
        const rawMediaUrls = mediaUrls || [];
        
        if (rawMediaUrls.length === 1) {
          const url = rawMediaUrls[0];
          
          if (url.startsWith('data:')) {
            // In-memory multipart upload for base64 photo
            const { blob, extension } = base64ToBlob(url);
            const formData = new FormData();
            formData.append('access_token', accessToken);
            formData.append('source', blob, `photo.${extension}`);
            formData.append('message', text);

            const photoRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
              method: 'POST',
              body: formData,
            });
            if (!photoRes.ok) throw new Error(await photoRes.text());
            const photoData = await photoRes.json();
            return { success: true, externalPostId: photoData.post_id || photoData.id };
          } else {
            // Standard URL upload
            const photoRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                access_token: accessToken,
                url: url,
                message: text,
              }),
            });
            if (!photoRes.ok) throw new Error(await photoRes.text());
            const photoData = await photoRes.json();
            return { success: true, externalPostId: photoData.post_id || photoData.id };
          }
        } else {
          // Carousel/Multi-photo
          const attachedMedia = [];
          for (const url of rawMediaUrls) {
            if (url.startsWith('data:')) {
              const { blob, extension } = base64ToBlob(url);
              const formData = new FormData();
              formData.append('access_token', accessToken);
              formData.append('source', blob, `photo.${extension}`);
              formData.append('published', 'false');

              const photoUploadRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
                method: 'POST',
                body: formData,
              });
              if (!photoUploadRes.ok) throw new Error(await photoUploadRes.text());
              const pData = await photoUploadRes.json();
              attachedMedia.push({ media_fbid: pData.id });
            } else {
              const photoUploadRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  access_token: accessToken,
                  url: url,
                  published: false,
                }),
              });
              if (!photoUploadRes.ok) throw new Error(await photoUploadRes.text());
              const pData = await photoUploadRes.json();
              attachedMedia.push({ media_fbid: pData.id });
            }
          }

          const carouselRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/feed`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              access_token: accessToken,
              message: text,
              attached_media: attachedMedia,
            }),
          });
          if (!carouselRes.ok) throw new Error(await carouselRes.text());
          const carouselData = await carouselRes.json();
          return { success: true, externalPostId: carouselData.id };
        }
      }
    }

    // Text Only
    const feedRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: accessToken,
        message: text,
      }),
    });

    if (!feedRes.ok) throw new Error(await feedRes.text());
    const feedData = await feedRes.json();
    return { success: true, externalPostId: feedData.id };

  } catch (error: any) {
    logError(`[Facebook Publish] Error: ${error.message}`);
    return { success: false, error: error.message };
  } finally {
    // Cleanup temporary files
    for (const filePath of filesToCleanup) {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        console.warn(`[Facebook Publish] Failed to clean up temp file ${filePath}:`, e);
      }
    }
  }
}

export async function fetchFacebookComments(postId: string, accessToken: string) {
  try {
    // Fetch comments for a specific post
    const res = await fetchWithRetry(`https://graph.facebook.com/v20.0/${postId}/comments?fields=id,message,from,created_time,comments{id,message,from,created_time}&access_token=${accessToken}`);
    if (!res.ok) throw new Error(await res.text());
    
    const data = await res.json();
    const formattedComments: any[] = [];
 
    for (const comment of data.data || []) {
      formattedComments.push({
        externalCommentId: comment.id,
        externalPostId: postId,
        authorName: comment.from?.name || 'Facebook User',
        authorAvatar: comment.from?.id ? `https://graph.facebook.com/${comment.from.id}/picture?type=small` : null,
        text: comment.message,
        createdAt: comment.created_time,
        isReply: false,
        replies: (comment.comments?.data || []).map((reply: any) => ({
          id: reply.id,
          author: reply.from?.name || 'Facebook User',
          text: reply.message,
          createdAt: reply.created_time,
        })),
      });
    }
 
    return formattedComments;
  } catch (error: any) {
    logError(`[Facebook Comments] Error: ${error.message}`);
    return [];
  }
}

export async function replyToFacebookComment(commentId: string, accessToken: string, message: string) {
  try {
    const res = await fetchWithRetry(`https://graph.facebook.com/v20.0/${commentId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: accessToken,
        message: message,
      }),
    });

    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  } catch (error: any) {
    logError(`[Facebook Reply] Error: ${error.message}`);
    return null;
  }
}

export async function fetchFacebookAnalytics(pageId: string, accessToken: string) {
  try {
    // Basic Page Insights (e.g., page_impressions, page_engaged_users)
    const res = await fetchWithRetry(`https://graph.facebook.com/v20.0/${pageId}/insights?metric=page_impressions,page_engaged_users&period=day&access_token=${accessToken}`);
    if (!res.ok) throw new Error(await res.text());
    
    const data = await res.json();
    let impressions = 0;
    let engagements = 0;
 
    for (const item of data.data || []) {
      if (item.name === 'page_impressions' && item.values?.length > 0) {
        impressions += parseInt(item.values[0].value) || 0;
      }
      if (item.name === 'page_engaged_users' && item.values?.length > 0) {
        engagements += parseInt(item.values[0].value) || 0;
      }
    }
 
    return {
      impressions,
      engagements,
      likes: 0, // Page likes are separate, requiring `fields=fan_count`
    };
  } catch (error: any) {
    logError(`[Facebook Analytics] Error: ${error.message}`);
    return { impressions: 0, engagements: 0, likes: 0 };
  }
}

export async function fetchFacebookPostAnalytics(postId: string, accessToken: string) {
  try {
    // 1. Fetch Reactions, Comments and Shares
    let likes = 0;
    let comments = 0;
    let shares = 0;

    let fieldsRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${postId}?fields=reactions.summary(true),comments.summary(true),shares&access_token=${accessToken}`);
    if (!fieldsRes.ok) {
      // Fallback: If 'shares' is not supported on this node (e.g. video/reel/photo without shares support), query without it
      fieldsRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${postId}?fields=reactions.summary(true),comments.summary(true)&access_token=${accessToken}`);
    }

    if (fieldsRes.ok) {
      const data = await fieldsRes.json();
      likes = data.reactions?.summary?.total_count || 0;
      comments = data.comments?.summary?.total_count || 0;
      shares = data.shares?.count || 0;
    } else {
      logError(`[Facebook Post Fields] Error: ${await fieldsRes.text()}`);
    }

    // 2. Fetch Post Insights (Impressions and Reach)
    let impressions = 0;
    let reach = 0;
    const insightsRes = await fetchWithRetry(`https://graph.facebook.com/v20.0/${postId}/insights?metric=post_impressions,post_impressions_unique&access_token=${accessToken}`);
    
    if (insightsRes.ok) {
      const insightsData = await insightsRes.json();
      for (const item of insightsData.data || []) {
        if (item.name === 'post_impressions' && item.values?.length > 0) {
          impressions = item.values[0].value || 0;
        }
        if (item.name === 'post_impressions_unique' && item.values?.length > 0) {
          reach = item.values[0].value || 0;
        }
      }
    } else {
      logError(`[Facebook Post Insights] Error: ${await insightsRes.text()}`);
    }

    return {
      likes,
      comments,
      shares,
      impressions,
      reach,
    };
  } catch (error: any) {
    logError(`[Facebook Post Analytics] Error: ${error.message}`);
    return { likes: 0, comments: 0, shares: 0, impressions: 0, reach: 0 };
  }
}
