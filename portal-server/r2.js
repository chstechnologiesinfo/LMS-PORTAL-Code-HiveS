import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, '') || '';
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

export function isR2Configured() {
  const { accountId, accessKeyId, secretAccessKey, bucket } = getR2Config();
  return Boolean(accountId && accessKeyId && secretAccessKey && bucket);
}

function getR2Client() {
  const { accountId, accessKeyId, secretAccessKey } = getR2Config();
  if (!accountId || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export async function createR2UploadUrl({ trainerId, fileName, contentType }) {
  const client = getR2Client();
  const { bucket, publicUrl } = getR2Config();
  if (!client || !bucket) return null;

  const safeName = String(fileName || 'recording.mp4')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-80);
  const r2Key = `videos/${trainerId}/${Date.now()}-${safeName}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: r2Key,
    ContentType: contentType || 'video/mp4',
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 3600 });
  const resolvedPublicUrl = publicUrl ? `${publicUrl}/${r2Key}` : '';

  return { uploadUrl, r2Key, publicUrl: resolvedPublicUrl };
}

export async function resolveVideoPlaybackUrl(video) {
  if (!video || !video.r2Key) return video;

  const { bucket, publicUrl } = getR2Config();
  if (publicUrl) {
    return { ...video, videoUrl: `${publicUrl}/${video.r2Key}` };
  }

  const client = getR2Client();
  if (!client || !bucket) return video;

  try {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: video.r2Key,
    });
    const signedUrl = await getSignedUrl(client, command, { expiresIn: 7200 });
    return { ...video, videoUrl: signedUrl };
  } catch (err) {
    console.error('[R2] Failed to sign playback URL:', err.message);
    return video;
  }
}

export async function resolveVideosPlaybackUrls(videos = []) {
  if (!Array.isArray(videos) || videos.length === 0) return [];
  return Promise.all(videos.map((v) => resolveVideoPlaybackUrl(v)));
}

export async function deleteR2Object(r2Key) {
  if (!r2Key) return false;
  const client = getR2Client();
  const { bucket } = getR2Config();
  if (!client || !bucket) return false;

  try {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: r2Key }));
    return true;
  } catch (err) {
    console.error('[R2] Failed to delete object:', err.message);
    return false;
  }
}
