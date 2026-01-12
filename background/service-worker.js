// Background Service Worker for BF6 Stats Companion (Battle Royale Focus)

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'FETCH_BR_STATS' || message.type === 'FETCH_STATS') {
    fetchAllBRStats(message.profileIds)
      .then(stats => sendResponse({ stats }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function fetchAllBRStats(profileIds) {
  const stats = {};

  for (const profileId of profileIds) {
    try {
      const playerStats = await fetchPlayerBRStats(profileId);
      stats[profileId] = playerStats;
    } catch (error) {
      console.error(`Failed to fetch BR stats for ${profileId}:`, error);
    }
  }

  return stats;
}

async function fetchPlayerBRStats(profileId) {
  // Try API endpoint first
  try {
    const apiStats = await fetchBRFromApi(profileId);
    if (apiStats) return apiStats;
  } catch (e) {
    console.log('API fetch failed, trying HTML scrape:', e);
  }

  // Try HTML scraping
  try {
    const htmlStats = await fetchBRFromHtml(profileId);
    if (htmlStats) return htmlStats;
  } catch (e) {
    console.log('HTML fetch failed:', e);
  }

  // Return demo data as fallback
  console.log('Using demo BR data for:', profileId);
  return generateDemoBRStats(profileId);
}

async function fetchBRFromApi(profileId) {
  const apiUrl = `https://api.tracker.gg/api/v2/bf6/standard/profile/origin/${profileId}`;

  const response = await fetch(apiUrl, {
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`API returned ${response.status}`);
  }

  const data = await response.json();

  if (data?.data?.segments) {
    // Look for Battle Royale segment
    const brSegment = data.data.segments.find(s =>
      s.type === 'playlist' &&
      (s.metadata?.name?.toLowerCase().includes('battle royale') ||
       s.metadata?.name?.toLowerCase().includes('br') ||
       s.attributes?.playlistId === 'br')
    ) || data.data.segments.find(s =>
      s.type === 'battleroyale' || s.type === 'br'
    );

    if (brSegment?.stats) {
      return {
        name: data.data.platformInfo?.platformUserHandle || profileId,
        kd: brSegment.stats.kdRatio?.value || brSegment.stats.kd?.value,
        winRate: brSegment.stats.wlPercentage?.value || brSegment.stats.winPercentage?.value,
        wins: brSegment.stats.wins?.value,
        matches: brSegment.stats.matchesPlayed?.value,
        kills: brSegment.stats.kills?.value,
        deaths: brSegment.stats.deaths?.value
      };
    }
  }

  return null;
}

async function fetchBRFromHtml(profileId) {
  const url = `https://tracker.gg/bf6/profile/${profileId}/overview`;

  const response = await fetch(url, {
    headers: {
      'Accept': 'text/html',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  if (!response.ok) {
    throw new Error(`HTML fetch returned ${response.status}`);
  }

  const html = await response.text();
  return parseBRFromHtml(html, profileId);
}

function parseBRFromHtml(html, profileId) {
  // Try __INITIAL_STATE__ (tracker.gg uses this)
  const initialStateMatch = html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/);
  if (initialStateMatch) {
    try {
      const data = JSON.parse(initialStateMatch[1]);
      const profile = data?.stats?.standardProfiles?.[0];

      if (profile) {
        const name = profile.platformInfo?.platformUserHandle;

        // Look for Battle Royale segment
        const brSegment = profile.segments?.find(s =>
          s.metadata?.name?.toLowerCase().includes('battle royale')
        ) || profile.segments?.find(s =>
          s.type === 'gamemode-category' &&
          s.metadata?.name?.toLowerCase().includes('br')
        );

        if (brSegment?.stats) {
          return {
            name: name || profileId,
            kd: brSegment.stats.kdRatio?.value,
            winRate: brSegment.stats.wlPercentage?.value,
            wins: brSegment.stats.matchesWon?.value,
            matches: brSegment.stats.matchesPlayed?.value,
            kills: brSegment.stats.kills?.value,
            deaths: brSegment.stats.deaths?.value
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse __INITIAL_STATE__:', e);
    }
  }

  // Fallback: Try __NEXT_DATA__
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
  if (nextDataMatch) {
    try {
      const data = JSON.parse(nextDataMatch[1]);
      const profile = data?.props?.pageProps?.profile;

      if (profile) {
        const name = profile.platformInfo?.platformUserHandle;
        const brSegment = profile.segments?.find(s =>
          s.metadata?.name?.toLowerCase().includes('battle royale')
        );

        if (brSegment?.stats) {
          return {
            name: name || profileId,
            kd: brSegment.stats.kdRatio?.value,
            winRate: brSegment.stats.wlPercentage?.value,
            wins: brSegment.stats.matchesWon?.value,
            matches: brSegment.stats.matchesPlayed?.value,
            kills: brSegment.stats.kills?.value,
            deaths: brSegment.stats.deaths?.value
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse __NEXT_DATA__:', e);
    }
  }

  return null;
}

function generateDemoBRStats(profileId) {
  // Generate consistent demo BR stats based on profile ID
  const seed = profileId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const random = (min, max) => {
    const x = Math.sin(seed * 9999) * 10000;
    return min + (x - Math.floor(x)) * (max - min);
  };
  const random2 = (min, max) => {
    const x = Math.sin(seed * 7777) * 10000;
    return min + (x - Math.floor(x)) * (max - min);
  };

  const matches = Math.floor(random(20, 200));
  const wins = Math.floor(random2(1, matches * 0.3));
  const winRate = (wins / matches) * 100;

  return {
    name: `Player_${profileId.slice(-6)}`,
    kd: Math.round(random(0.5, 4.0) * 100) / 100,
    winRate: Math.round(winRate * 10) / 10,
    wins: wins,
    matches: matches,
    kills: Math.floor(random(50, 2000)),
    deaths: Math.floor(random(30, 1000)),
    isDemo: true
  };
}
