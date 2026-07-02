import fs from 'fs';

export type InstagramComment = {
  id: string;
  text: string;
  timestamp: string;
  username: string;
  replies?: { data: InstagramCommentReply[] };
};

export type InstagramCommentReply = {
  id: string;
  text: string;
  timestamp: string;
  username: string;
};

export async function fetchInstagramComments(
  mediaId: string,
  accessToken: string
): Promise<InstagramComment[]> {
  try {
    if (accessToken === 'mock_bypass_token' || mediaId.startsWith('mock_')) {
      return [
        {
          id: `mock_comment_${Date.now()}`,
          text: 'This is a mock comment for testing! 🔥',
          timestamp: new Date().toISOString(),
          username: 'mock_user',
          replies: { data: [] }
        }
      ];
    }

    const isIgToken = accessToken.startsWith('IGA') || accessToken.startsWith('IGQ');
    const baseUrl = isIgToken ? 'https://graph.instagram.com/v20.0' : 'https://graph.facebook.com/v20.0';

    // Fetch comments and their replies
    const url = `${baseUrl}/${mediaId}/comments?fields=id,text,timestamp,username,replies{id,text,timestamp,username}&access_token=${accessToken}`;
    const res = await fetch(url);
    if (!res.ok) {
      const errorText = await res.text();
      fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Fetch comments error: ${errorText}\n`);
      return [];
    }

    const data = await res.json();
    console.log(`[Instagram Comments] Fetched ${data.data?.length || 0} comments for media ${mediaId}`);
    return data.data || [];
  } catch (error) {
    fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Fetch comments exception: ${error}\n`);
    return [];
  }
}

export async function replyToInstagramComment(
  commentId: string,
  message: string,
  accessToken: string
): Promise<{ id: string } | null> {
  try {
    if (accessToken === 'mock_bypass_token' || commentId.startsWith('mock_')) {
      return { id: `mock_reply_${Date.now()}` };
    }

    const isIgToken = accessToken.startsWith('IGA') || accessToken.startsWith('IGQ');
    const baseUrl = isIgToken ? 'https://graph.instagram.com/v20.0' : 'https://graph.facebook.com/v20.0';

    const url = `${baseUrl}/${commentId}/replies?message=${encodeURIComponent(message)}&access_token=${accessToken}`;
    const res = await fetch(url, { method: 'POST' });
    
    if (!res.ok) {
      const errorText = await res.text();
      fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Reply to comment error: ${errorText}\n`);
      return null;
    }

    const data = await res.json();
    return data;
  } catch (error) {
    fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Reply to comment exception: ${error}\n`);
    return null;
  }
}
