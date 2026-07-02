import fs from 'fs';
import { fetchWithRetry } from './retry';

interface PublishResult {
  success: boolean;
  externalPostId?: string;
  error?: string;
}

/**
 * Publishes a text/media post to LinkedIn using the UGC Posts API.
 * 
 * @param accessToken Long-lived LinkedIn OAuth token
 * @param platformId LinkedIn member sub/id (without urn:li:person:)
 * @param text The commentary text of the post
 * @param mediaDataUrls Array of base64 data URLs for images
 */
export async function publishToLinkedIn(
  accessToken: string,
  platformId: string,
  text: string,
  mediaDataUrls?: string[]
): Promise<PublishResult> {
  try {
    const assetUrns: string[] = [];

    if (mediaDataUrls && mediaDataUrls.length > 0) {
      for (const dataUrl of mediaDataUrls) {
        // Parse the data URL
        const match = dataUrl.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
        if (!match) {
          throw new Error('Invalid media format: must be a base64 image data URL.');
        }

        const contentType = match[1];
        const base64Data = match[2];
        const buffer = Buffer.from(base64Data, 'base64');

        // 1. Register the upload asset
        const registerRes = await fetchWithRetry('https://api.linkedin.com/v2/assets?action=registerUpload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'X-Restli-Protocol-Version': '2.0.0',
          },
          body: JSON.stringify({
            registerUploadRequest: {
              recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
              owner: `urn:li:person:${platformId}`,
              serviceRelationships: [
                {
                  relationshipType: 'OWNER',
                  identifier: 'urn:li:userGeneratedContent',
                },
              ],
            },
          }),
        });

        if (!registerRes.ok) {
          const errText = await registerRes.text();
          throw new Error(`Failed to register asset: ${registerRes.status} - ${errText}`);
        }

        const registerData = await registerRes.json();
        const uploadUrl = registerData.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].uploadUrl;
        const assetUrn = registerData.value.asset;
        const recipeHeaders = registerData.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].headers;

        // 2. Upload binary buffer to LinkedIn S3 URL
        const uploadHeaders: Record<string, string> = {
          'Content-Type': contentType,
        };
        if (recipeHeaders) {
          Object.assign(uploadHeaders, recipeHeaders);
        }

        const uploadRes = await fetchWithRetry(uploadUrl, {
          method: 'PUT',
          headers: uploadHeaders,
          body: buffer,
        });

        if (!uploadRes.ok) {
          const errText = await uploadRes.text();
          throw new Error(`Failed to upload binary asset: ${uploadRes.status} - ${errText}`);
        }

        assetUrns.push(assetUrn);
      }
    }

    // 3. Create the UGC Post
    const postBody: any = {
      author: `urn:li:person:${platformId}`,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: text,
          },
          shareMediaCategory: assetUrns.length > 0 ? 'IMAGE' : 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    if (assetUrns.length > 0) {
      postBody.specificContent['com.linkedin.ugc.ShareContent'].media = assetUrns.map((urn) => ({
        status: 'READY',
        description: {
          text: 'Post image',
        },
        media: urn,
      }));
    }

    const postRes = await fetchWithRetry('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(postBody),
    });

    if (!postRes.ok) {
      const errText = await postRes.text();
      throw new Error(`Failed to create UGC post: ${postRes.status} - ${errText}`);
    }

    const postData = await postRes.json();
    return {
      success: true,
      externalPostId: postData.id,
    };
  } catch (err: any) {
    const errMsg = `[publishToLinkedIn] Error: ${err.message}`;
    console.error(errMsg);
    try {
      fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
    } catch (e) {}
    return {
      success: false,
      error: err.message,
    };
  }
}

interface SocialActionsResult {
  likes: number;
  comments: number;
}

/**
 * Fetches the reactions (likes) and comments count for a published LinkedIn post.
 * 
 * @param accessToken LinkedIn OAuth token
 * @param postUrn The external post ID (share or ugcPost URN)
 */
export async function getPostSocialActions(
  accessToken: string,
  postUrn: string
): Promise<SocialActionsResult> {
  try {
    const url = `https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postUrn)}`;
    const res = await fetchWithRetry(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
        'LinkedIn-Version': '202509',
      },
    });

    if (!res.ok) {
      console.warn(`[getPostSocialActions] Failed to fetch social actions for ${postUrn}. Status: ${res.status}`);
      return { likes: 0, comments: 0 };
    }

    const data = await res.json();
    return {
      likes: data.likesSummary?.totalLikes || 0,
      comments: data.commentsSummary?.totalComments || 0,
    };
  } catch (err: any) {
    console.error(`[getPostSocialActions] Error for ${postUrn}:`, err.message);
    return { likes: 0, comments: 0 };
  }
}

