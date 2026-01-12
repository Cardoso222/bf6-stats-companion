// BF6 Stats Companion - Content Script (Battle Royale Focus)

(function () {
  'use strict';

  // State
  let state = {
    myProfile: null,
    friends: [],
    statsCache: {},
    panelOpen: false
  };

  // Initialize
  init();

  async function init() {
    await loadState();
    injectButton();
    injectPanel();
    injectModal();

    // Try to extract current page profile
    const currentProfile = extractCurrentPageProfile();
    if (currentProfile) {
      state.statsCache[currentProfile.id] = {
        ...currentProfile,
        fetchedAt: new Date().toISOString()
      };
      await saveState();
    }
  }

  // Inject floating button
  function injectButton() {
    const btn = document.createElement('button');
    btn.id = 'bf6-companion-btn';
    btn.title = 'BF6 Battle Royale Stats';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
      </svg>
    `;
    btn.addEventListener('click', togglePanel);
    document.body.appendChild(btn);
  }

  // Inject panel
  function injectPanel() {
    const panel = document.createElement('div');
    panel.id = 'bf6-companion-panel';
    panel.innerHTML = `
      <div class="bf6-panel-header">
        <h2>BF6 Battle Royale Stats</h2>
        <button class="bf6-panel-close" id="bf6-close-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div class="bf6-panel-body" id="bf6-panel-body">
        <!-- Content injected dynamically -->
      </div>
    `;
    document.body.appendChild(panel);

    document.getElementById('bf6-close-btn').addEventListener('click', togglePanel);
  }

  // Inject modal for adding friends
  function injectModal() {
    const modal = document.createElement('div');
    modal.className = 'bf6-modal-overlay';
    modal.id = 'bf6-modal';
    modal.innerHTML = `
      <div class="bf6-modal">
        <h3>Add Friend</h3>
        <input type="text" id="bf6-friend-input" placeholder="Friend's profile URL or ID">
        <div class="bf6-modal-actions">
          <button class="bf6-btn-cancel" id="bf6-modal-cancel">Cancel</button>
          <button class="bf6-btn-confirm" id="bf6-modal-confirm">Add</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.getElementById('bf6-modal-cancel').addEventListener('click', closeModal);
    document.getElementById('bf6-modal-confirm').addEventListener('click', confirmAddFriend);
  }

  function togglePanel() {
    state.panelOpen = !state.panelOpen;
    const panel = document.getElementById('bf6-companion-panel');
    if (state.panelOpen) {
      panel.classList.add('open');
      renderPanel();
    } else {
      panel.classList.remove('open');
    }
  }

  function renderPanel() {
    const body = document.getElementById('bf6-panel-body');
    const currentProfile = extractCurrentPageProfile();

    // Update cache with current page data
    if (currentProfile) {
      state.statsCache[currentProfile.id] = {
        ...currentProfile,
        fetchedAt: new Date().toISOString()
      };
    }

    let html = '';

    // Current page profile section
    if (currentProfile) {
      const isTracked = currentProfile.id === state.myProfile ||
        state.friends.some(f => f.id === currentProfile.id);

      html += `
        <div class="bf6-current-profile">
          <div class="bf6-current-profile-info">
            <div>
              <div class="bf6-current-profile-name">${currentProfile.name}</div>
              <div class="bf6-current-profile-stats">
                <span>K/D: <span class="value">${currentProfile.kd?.toFixed(2) || '-'}</span></span>
                <span>Win: <span class="value">${currentProfile.winRate?.toFixed(1) || '-'}%</span></span>
                ${currentProfile.matches ? `<span>Matches: <span class="value">${currentProfile.matches}</span></span>` : ''}
              </div>
            </div>
          </div>
          ${!isTracked ? `<button class="bf6-btn-add" id="bf6-add-current">+ Track</button>` : ''}
        </div>
      `;
    }

    // Actions
    html += `
      <div class="bf6-actions">
        <button class="bf6-btn-secondary" id="bf6-add-friend-btn">+ Add Friend</button>
        <button class="bf6-btn-icon" id="bf6-refresh-btn" title="Refresh">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>
    `;

    // Comparison table
    const allProfiles = [];
    if (state.myProfile) {
      allProfiles.push({ id: state.myProfile, isMe: true });
    }
    state.friends.forEach(f => {
      allProfiles.push({ id: f.id, isMe: false });
    });

    const statsData = allProfiles
      .map(p => ({ ...p, stats: state.statsCache[p.id] }))
      .filter(p => p.stats);

    if (statsData.length > 0) {
      const bestKd = Math.max(...statsData.map(p => p.stats.kd || 0));
      const bestWin = Math.max(...statsData.map(p => p.stats.winRate || 0));
      const bestWins = Math.max(...statsData.map(p => p.stats.wins || 0));

      html += `
        <div class="bf6-section-title">Battle Royale Comparison</div>
        <table class="bf6-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>K/D</th>
              <th>Win %</th>
              <th>Wins</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
      `;

      statsData.forEach(player => {
        const name = player.stats.name || player.id.slice(-6);
        const kd = player.stats.kd?.toFixed(2) || '-';
        const winRate = player.stats.winRate?.toFixed(1) || '-';
        const wins = player.stats.wins || '-';
        const kdBest = player.stats.kd === bestKd && statsData.length > 1 ? 'best' : '';
        const winBest = player.stats.winRate === bestWin && statsData.length > 1 ? 'best' : '';
        const winsBest = player.stats.wins === bestWins && statsData.length > 1 ? 'best' : '';

        html += `
          <tr>
            <td>
              <span class="bf6-player-name ${player.isMe ? 'is-you' : ''}">
                ${name}
                ${player.isMe ? '<span class="bf6-badge">YOU</span>' : ''}
              </span>
            </td>
            <td><span class="bf6-stat-value ${kdBest}">${kd}</span></td>
            <td><span class="bf6-stat-value ${winBest}">${winRate}%</span></td>
            <td><span class="bf6-stat-value ${winsBest}">${wins}</span></td>
            <td>
              ${!player.isMe ? `<button class="bf6-btn-remove" data-id="${player.id}">×</button>` : ''}
            </td>
          </tr>
        `;
      });

      html += `</tbody></table>`;

      // Insights
      if (statsData.length >= 2) {
        html += renderInsights(statsData);
      }
    } else {
      html += `
        <div class="bf6-empty">
          <p>No profiles tracked yet.</p>
          <p style="font-size: 12px; margin-top: 8px;">
            Click "+ Track" above to add the current profile,<br>
            or use "+ Add Friend" to add by URL/ID.
          </p>
        </div>
      `;
    }

    body.innerHTML = html;

    // Attach event listeners
    const addCurrentBtn = document.getElementById('bf6-add-current');
    if (addCurrentBtn) {
      addCurrentBtn.addEventListener('click', () => {
        if (currentProfile) {
          if (!state.myProfile) {
            state.myProfile = currentProfile.id;
          } else {
            state.friends.push({
              id: currentProfile.id,
              addedAt: new Date().toISOString()
            });
          }
          saveState().then(() => renderPanel());
        }
      });
    }

    document.getElementById('bf6-add-friend-btn')?.addEventListener('click', openModal);
    document.getElementById('bf6-refresh-btn')?.addEventListener('click', refreshStats);

    document.querySelectorAll('.bf6-btn-remove').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.dataset.id;
        state.friends = state.friends.filter(f => f.id !== id);
        await saveState();
        renderPanel();
      });
    });
  }

  function renderInsights(statsData) {
    const insights = [];
    const myData = statsData.find(p => p.isMe);

    const avgKd = statsData.reduce((sum, p) => sum + (p.stats.kd || 0), 0) / statsData.length;
    const totalWins = statsData.reduce((sum, p) => sum + (p.stats.wins || 0), 0);
    const kdRanked = [...statsData].sort((a, b) => (b.stats.kd || 0) - (a.stats.kd || 0));
    const winRanked = [...statsData].sort((a, b) => (b.stats.winRate || 0) - (a.stats.winRate || 0));
    const winsRanked = [...statsData].sort((a, b) => (b.stats.wins || 0) - (a.stats.wins || 0));

    if (myData) {
      const myKdRank = kdRanked.findIndex(p => p.isMe) + 1;
      if (myKdRank === 1) {
        insights.push('You have the best BR K/D in the squad!');
      } else {
        insights.push(`Your BR K/D ranks #${myKdRank} in the squad`);
      }
    }

    const winLeader = winsRanked[0];
    if (winLeader.stats.wins) {
      const winLeaderName = winLeader.stats.name || winLeader.id.slice(-6);
      insights.push(`${winLeaderName} leads with ${winLeader.stats.wins} BR wins`);
    }

    insights.push(`Squad average BR K/D: ${avgKd.toFixed(2)}`);
    insights.push(`Squad total BR wins: ${totalWins}`);

    if (myData && myData.stats.kd) {
      const kdDiff = ((myData.stats.kd - avgKd) / avgKd * 100).toFixed(0);
      if (kdDiff > 0) {
        insights.push(`Your K/D is ${kdDiff}% above squad average`);
      } else if (kdDiff < 0) {
        insights.push(`Your K/D is ${Math.abs(kdDiff)}% below squad average`);
      }
    }

    let html = `
      <div class="bf6-section-title">Battle Royale Insights</div>
      <div class="bf6-insights">
        <ul class="bf6-insights-list">
    `;
    insights.forEach(text => {
      html += `<li>${text}</li>`;
    });
    html += `</ul></div>`;

    return html;
  }

  function openModal() {
    document.getElementById('bf6-modal').classList.add('open');
    document.getElementById('bf6-friend-input').value = '';
    document.getElementById('bf6-friend-input').focus();
  }

  function closeModal() {
    document.getElementById('bf6-modal').classList.remove('open');
  }

  async function confirmAddFriend() {
    const input = document.getElementById('bf6-friend-input').value.trim();
    const profileId = parseProfileId(input);

    if (!profileId) {
      alert('Please enter a valid tracker.gg profile URL or ID');
      return;
    }

    if (profileId === state.myProfile) {
      alert('This is your own profile!');
      return;
    }

    if (state.friends.some(f => f.id === profileId)) {
      alert('This friend is already added!');
      return;
    }

    // If no myProfile set yet, set this as myProfile
    if (!state.myProfile) {
      state.myProfile = profileId;
    } else {
      state.friends.push({
        id: profileId,
        addedAt: new Date().toISOString()
      });
    }

    await saveState();
    closeModal();

    // Fetch stats for the new profile
    await fetchStatsForProfile(profileId);
    renderPanel();
  }

  async function refreshStats() {
    const body = document.getElementById('bf6-panel-body');
    body.innerHTML = `
      <div class="bf6-loading">
        <div class="bf6-spinner"></div>
        <p>Refreshing Battle Royale stats...</p>
      </div>
    `;

    // Get current page profile ID
    const currentPageMatch = window.location.href.match(/tracker\.gg\/bf6\/profile\/(\d+)/);
    const currentPageId = currentPageMatch ? currentPageMatch[1] : null;

    // Fetch stats for all tracked profiles
    const allIds = [state.myProfile, ...state.friends.map(f => f.id)].filter(Boolean);

    for (const id of allIds) {
      // For current page, use DOM extraction (more reliable)
      if (id === currentPageId) {
        const currentProfile = extractCurrentPageProfile();
        if (currentProfile) {
          state.statsCache[id] = {
            ...currentProfile,
            fetchedAt: new Date().toISOString()
          };
          await saveState();
        }
      } else {
        // For other profiles, fetch via service worker
        await fetchStatsForProfile(id);
      }
    }

    renderPanel();
  }

  async function fetchStatsForProfile(profileId) {
    // Get existing cached data to preserve the name
    const existingData = state.statsCache[profileId];

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'FETCH_BR_STATS',
        profileIds: [profileId]
      });

      if (response.stats && response.stats[profileId]) {
        const newStats = response.stats[profileId];

        // If new data is demo data but we have a real name cached, preserve it
        if (newStats.isDemo && existingData?.name && !existingData.name.startsWith('Player_')) {
          newStats.name = existingData.name;
        }

        state.statsCache[profileId] = {
          ...newStats,
          fetchedAt: new Date().toISOString()
        };
        await saveState();
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  }

  // Extract Battle Royale profile data from current page
  function extractCurrentPageProfile() {
    const url = window.location.href;
    const match = url.match(/tracker\.gg\/bf6\/profile\/(\d+)/);
    if (!match) return null;

    const profileId = match[1];

    // Try to extract from __INITIAL_STATE__ first (most reliable)
    if (window.__INITIAL_STATE__?.stats?.standardProfiles?.[0]) {
      const profile = window.__INITIAL_STATE__.stats.standardProfiles[0];
      const name = profile.platformInfo?.platformUserHandle;

      // Find Battle Royale segment
      const brSegment = profile.segments?.find(s =>
        s.metadata?.name?.toLowerCase().includes('battle royale')
      );

      if (brSegment?.stats) {
        console.log('BF6 Companion - Extracted from __INITIAL_STATE__');
        return {
          id: profileId,
          name: name || `Player_${profileId.slice(-6)}`,
          kd: brSegment.stats.kdRatio?.value,
          winRate: brSegment.stats.wlPercentage?.value,
          wins: brSegment.stats.matchesWon?.value,
          matches: brSegment.stats.matchesPlayed?.value,
          kills: brSegment.stats.kills?.value,
          deaths: brSegment.stats.deaths?.value
        };
      }
    }

    // Fallback: DOM scraping
    let name = null;
    let kd = null;
    let winRate = null;
    let wins = null;
    let matches = null;
    let kills = null;
    let deaths = null;

    // Get player name from page title
    const titleMatch = document.title.match(/^([^']+)'s/);
    if (titleMatch) {
      name = titleMatch[1];
    }

    // Find Battle Royale card by looking for .v3-card with "Battle Royale" title
    const cards = document.querySelectorAll('.v3-card');
    let brCard = null;

    for (const card of cards) {
      const title = card.querySelector('.v3-card__title, h2, h3');
      if (title && title.textContent.toLowerCase().includes('battle royale')) {
        brCard = card;
        break;
      }
    }

    // Fallback: search for heading with Battle Royale text
    if (!brCard) {
      const headings = document.querySelectorAll('h2, h3, [role="heading"]');
      for (const heading of headings) {
        if (heading.textContent.trim().toLowerCase() === 'battle royale') {
          brCard = heading.closest('.v3-card') ||
                   heading.closest('[class*="card"]') ||
                   heading.closest('section') ||
                   heading.parentElement?.parentElement;
          break;
        }
      }
    }

    if (brCard) {
      // Parse the text content - it follows a label/value pattern on separate lines
      const text = brCard.innerText;
      const lines = text.split('\n').map(l => l.trim()).filter(l => l);

      // Create a map of label -> value
      for (let i = 0; i < lines.length - 1; i++) {
        const label = lines[i].toLowerCase();
        const value = lines[i + 1];

        // K/D ratio - match exact "k/d" to avoid matching other stats
        if (label === 'k/d' && !kd) {
          const val = parseFloat(value.replace(',', ''));
          if (!isNaN(val) && val < 100) {
            kd = val;
          }
        }

        // Win % - match "win %" exactly
        if (label === 'win %' && !winRate) {
          const val = parseFloat(value.replace('%', '').replace(',', ''));
          if (!isNaN(val) && val <= 100) {
            winRate = val;
          }
        }

        // Wins - match "wins" exactly (not "duos wins" or "squads wins")
        if (label === 'wins' && !wins) {
          const val = parseInt(value.replace(',', ''));
          if (!isNaN(val)) {
            wins = val;
          }
        }

        // Matches Played
        if (label === 'matches played' && !matches) {
          const val = parseInt(value.replace(',', ''));
          if (!isNaN(val)) {
            matches = val;
          }
        }

        // Kills
        if (label === 'kills' && !kills) {
          const val = parseInt(value.replace(',', ''));
          if (!isNaN(val)) {
            kills = val;
          }
        }
      }
    }

    console.log('BF6 Companion - Extracted BR stats (DOM):', { name, kd, winRate, wins, matches, kills });

    return {
      id: profileId,
      name: name || `Player_${profileId.slice(-6)}`,
      kd: kd,
      winRate: winRate,
      wins: wins,
      matches: matches,
      kills: kills,
      deaths: deaths
    };
  }

  function parseProfileId(input) {
    if (!input) return null;

    const urlMatch = input.match(/tracker\.gg\/bf6\/profile\/(\d+)/);
    if (urlMatch) return urlMatch[1];

    if (/^\d+$/.test(input)) return input;

    return null;
  }

  async function loadState() {
    const stored = await chrome.storage.local.get(['myProfile', 'friends', 'statsCache']);
    state.myProfile = stored.myProfile || null;
    state.friends = stored.friends || [];
    state.statsCache = stored.statsCache || {};
  }

  async function saveState() {
    await chrome.storage.local.set({
      myProfile: state.myProfile,
      friends: state.friends,
      statsCache: state.statsCache
    });
  }
})();
