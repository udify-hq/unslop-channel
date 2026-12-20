# Get a free YouTube API key

Unslop works without a key: it reads the channel's public pages. There, exact upload dates are read only for the videos it checks closely. With a free YouTube Data API key, it reads the exact date of every video from YouTube's official API, so upload timing (bursts, many uploads in one day) is checked on the whole list.

The key is free. A channel check uses a small part of the daily quota Google gives every project.

## Get the key (about 5 minutes)

1. Open the [Google Cloud console](https://console.cloud.google.com/) and sign in with any Google account.
2. Create a project (any name, for example "unslop").
3. Go to **APIs & Services > Library**, search for **YouTube Data API v3** and click **Enable**.
4. Go to **APIs & Services > Credentials**, click **Create credentials > API key** and copy the key.
5. Recommended: click the key, and under **API restrictions** choose **Restrict key > YouTube Data API v3**.

Google's own guide, with screenshots: [Obtaining authorization credentials](https://developers.google.com/youtube/registering_an_application).

## Use it

- **Browser extension:** open the extension's options page, paste the key into **YouTube Data API key** and click **Save**. It stays in the extension's local storage and is sent only to the official API. **Clear data** on the panel deletes it.
- **Command line:** set it for the run: `YOUTUBE_API_KEY=your-key npx unslop-channel check @handle`.

The key only reads public data. It cannot see your channel's private analytics and cannot change anything on YouTube.
