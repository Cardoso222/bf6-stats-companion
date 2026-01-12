// DOM Elements
const setupSection = document.getElementById('setupSection');
const actionsSection = document.getElementById('actionsSection');
const comparisonSection = document.getElementById('comparisonSection');
const insightsSection = document.getElementById('insightsSection');
const loadingSection = document.getElementById('loadingSection');
const errorSection = document.getElementById('errorSection');
const addFriendModal = document.getElementById('addFriendModal');

const myProfileInput = document.getElementById('myProfileInput');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const addFriendBtn = document.getElementById('addFriendBtn');
const refreshBtn = document.getElementById('refreshBtn');
const friendInput = document.getElementById('friendInput');
const cancelAddBtn = document.getElementById('cancelAddBtn');
const confirmAddBtn = document.getElementById('confirmAddBtn');
const statsTableBody = document.getElementById('statsTableBody');
const insightsList = document.getElementById('insightsList');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');

// State
let state = {
  myProfile: null,
  friends: [],
  statsCache: {}
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  await render();
});

// Event Listeners
saveProfileBtn.addEventListener('click', async () => {
  const input = myProfileInput.value.trim();
  const profileId = parseProfileId(input);

  if (!profileId) {
    showError('Please enter a valid tracker.gg profile URL or ID');
    return;
  }

  state.myProfile = profileId;
  await saveState();
  await render();
  await refreshStats();
});

addFriendBtn.addEventListener('click', () => {
  addFriendModal.style.display = 'flex';
  friendInput.value = '';
  friendInput.focus();
});

cancelAddBtn.addEventListener('click', () => {
  addFriendModal.style.display = 'none';
});

confirmAddBtn.addEventListener('click', async () => {
  const input = friendInput.value.trim();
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

  state.friends.push({
    id: profileId,
    addedAt: new Date().toISOString()
  });

  await saveState();
  addFriendModal.style.display = 'none';
  await refreshStats();
});

refreshBtn.addEventListener('click', async () => {
  // Clear cache to force refresh
  state.statsCache = {};
  await saveState();
  await refreshStats();
});

retryBtn.addEventListener('click', async () => {
  await refreshStats();
});

// Close modal on background click
addFriendModal.addEventListener('click', (e) => {
  if (e.target === addFriendModal) {
    addFriendModal.style.display = 'none';
  }
});

// Functions
function parseProfileId(input) {
  if (!input) return null;

  // Check if it's a URL
  const urlMatch = input.match(/tracker\.gg\/bf6\/profile\/(\d+)/);
  if (urlMatch) {
    return urlMatch[1];
  }

  // Check if it's just an ID (numeric)
  if (/^\d+$/.test(input)) {
    return input;
  }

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

async function render() {
  if (!state.myProfile) {
    setupSection.style.display = 'block';
    actionsSection.style.display = 'none';
    comparisonSection.style.display = 'none';
    insightsSection.style.display = 'none';
    loadingSection.style.display = 'none';
    errorSection.style.display = 'none';
  } else {
    setupSection.style.display = 'none';
    actionsSection.style.display = 'flex';

    const allProfiles = [state.myProfile, ...state.friends.map(f => f.id)];
    const hasStats = allProfiles.some(id => state.statsCache[id]);

    if (hasStats) {
      renderComparison();
      renderInsights();
      comparisonSection.style.display = 'block';
      insightsSection.style.display = 'block';
    } else {
      comparisonSection.style.display = 'none';
      insightsSection.style.display = 'none';
    }
  }
}

async function refreshStats() {
  showLoading();

  try {
    const allProfiles = [state.myProfile, ...state.friends.map(f => f.id)];

    // Fetch stats via background service worker
    const response = await chrome.runtime.sendMessage({
      type: 'FETCH_STATS',
      profileIds: allProfiles
    });

    if (response.error) {
      throw new Error(response.error);
    }

    // Update cache
    for (const [profileId, stats] of Object.entries(response.stats)) {
      state.statsCache[profileId] = {
        ...stats,
        fetchedAt: new Date().toISOString()
      };
    }

    await saveState();
    hideLoading();
    await render();
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    showError(error.message || 'Failed to fetch stats. Please try again.');
  }
}

function renderComparison() {
  statsTableBody.innerHTML = '';

  const allProfiles = [
    { id: state.myProfile, isMe: true },
    ...state.friends.map(f => ({ id: f.id, isMe: false }))
  ];

  const statsData = allProfiles
    .map(p => ({
      ...p,
      stats: state.statsCache[p.id]
    }))
    .filter(p => p.stats);

  if (statsData.length === 0) {
    statsTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">No stats available yet</td>
      </tr>
    `;
    return;
  }

  // Find best values
  const bestKd = Math.max(...statsData.map(p => p.stats.kd || 0));
  const bestWinRate = Math.max(...statsData.map(p => p.stats.winRate || 0));

  statsData.forEach(player => {
    const row = document.createElement('tr');
    const name = player.stats.name || player.id.slice(-6);
    const kd = player.stats.kd?.toFixed(2) || '-';
    const winRate = player.stats.winRate?.toFixed(1) || '-';

    const kdBest = player.stats.kd === bestKd && statsData.length > 1 ? 'best' : '';
    const winBest = player.stats.winRate === bestWinRate && statsData.length > 1 ? 'best' : '';

    row.innerHTML = `
      <td>
        <span class="player-name ${player.isMe ? 'is-you' : ''}">
          ${name}
          ${player.isMe ? '<span class="badge">You</span>' : ''}
        </span>
      </td>
      <td><span class="stat-value ${kdBest}">${kd}</span></td>
      <td><span class="stat-value ${winBest}">${winRate}%</span></td>
      <td>
        ${!player.isMe ? `<button class="btn btn-danger remove-friend" data-id="${player.id}">×</button>` : ''}
      </td>
    `;

    statsTableBody.appendChild(row);
  });

  // Add remove friend event listeners
  document.querySelectorAll('.remove-friend').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      state.friends = state.friends.filter(f => f.id !== id);
      delete state.statsCache[id];
      await saveState();
      await render();
    });
  });
}

function renderInsights() {
  insightsList.innerHTML = '';

  const allProfiles = [
    { id: state.myProfile, isMe: true },
    ...state.friends.map(f => ({ id: f.id, isMe: false }))
  ];

  const statsData = allProfiles
    .map(p => ({
      ...p,
      stats: state.statsCache[p.id]
    }))
    .filter(p => p.stats);

  if (statsData.length < 2) {
    insightsList.innerHTML = '<li>Add friends to see comparison insights</li>';
    return;
  }

  const insights = [];
  const myStats = statsData.find(p => p.isMe)?.stats;

  // Calculate averages
  const avgKd = statsData.reduce((sum, p) => sum + (p.stats.kd || 0), 0) / statsData.length;
  const avgWinRate = statsData.reduce((sum, p) => sum + (p.stats.winRate || 0), 0) / statsData.length;

  // Find rankings
  const kdRanked = [...statsData].sort((a, b) => (b.stats.kd || 0) - (a.stats.kd || 0));
  const winRanked = [...statsData].sort((a, b) => (b.stats.winRate || 0) - (a.stats.winRate || 0));

  const myKdRank = kdRanked.findIndex(p => p.isMe) + 1;
  const myWinRank = winRanked.findIndex(p => p.isMe) + 1;

  // Generate insights
  if (myKdRank === 1) {
    insights.push('You have the best K/D in your squad!');
  } else {
    insights.push(`Your K/D ranks #${myKdRank} in the squad`);
  }

  if (myWinRank === 1) {
    insights.push('You have the best Win Rate!');
  } else {
    const leader = winRanked[0];
    const leaderName = leader.stats.name || leader.id.slice(-6);
    insights.push(`${leaderName} leads with ${leader.stats.winRate?.toFixed(1)}% win rate`);
  }

  insights.push(`Squad average K/D: ${avgKd.toFixed(2)}`);

  if (myStats) {
    const kdDiff = ((myStats.kd - avgKd) / avgKd * 100).toFixed(0);
    if (kdDiff > 0) {
      insights.push(`Your K/D is ${kdDiff}% above squad average`);
    } else if (kdDiff < 0) {
      insights.push(`Your K/D is ${Math.abs(kdDiff)}% below squad average`);
    }
  }

  insights.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text;
    insightsList.appendChild(li);
  });
}

function showLoading() {
  loadingSection.style.display = 'block';
  errorSection.style.display = 'none';
  comparisonSection.style.display = 'none';
  insightsSection.style.display = 'none';
}

function hideLoading() {
  loadingSection.style.display = 'none';
}

function showError(message) {
  errorMessage.textContent = message;
  errorSection.style.display = 'block';
  loadingSection.style.display = 'none';
}
