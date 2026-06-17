document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let state = {
        releases: [],
        filteredReleases: [],
        searchQuery: '',
        activeFilter: 'all',
        selectedRelease: null
    };

    // DOM Elements
    const elements = {
        refreshBtn: document.getElementById('refresh-btn'),
        btnText: document.getElementById('btn-text'),
        btnSpinner: document.getElementById('btn-spinner'),
        searchInput: document.getElementById('search-input'),
        clearSearchBtn: document.getElementById('clear-search-btn'),
        filterPills: document.querySelectorAll('.filter-pill'),
        releasesContainer: document.getElementById('releases-container'),
        statsInfo: document.getElementById('stats-info'),
        cacheIndicator: document.getElementById('cache-indicator'),
        
        // Modal elements
        tweetModal: document.getElementById('tweet-modal'),
        closeModalBtn: document.getElementById('close-modal-btn'),
        modalBadge: document.getElementById('modal-badge'),
        modalDate: document.getElementById('modal-date'),
        modalReleaseText: document.getElementById('modal-release-text'),
        tweetTextarea: document.getElementById('tweet-textarea'),
        charCount: document.getElementById('char-count'),
        progressCircle: document.getElementById('progress-circle'),
        tweetWarning: document.getElementById('tweet-warning'),
        copyBtn: document.getElementById('copy-btn'),
        tweetSubmitBtn: document.getElementById('tweet-submit-btn')
    };

    // Progress Ring Constants
    const RING_RADIUS = 12;
    const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~75.4
    elements.progressCircle.style.strokeDasharray = `${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;
    elements.progressCircle.style.strokeDashoffset = RING_CIRCUMFERENCE;

    // Initialize the app
    init();

    function init() {
        fetchReleases();
        setupEventListeners();
    }

    function setupEventListeners() {
        // Refresh Feed
        elements.refreshBtn.addEventListener('click', fetchReleases);

        // Search Input
        elements.searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value.toLowerCase().trim();
            if (state.searchQuery) {
                elements.clearSearchBtn.classList.remove('hidden');
            } else {
                elements.clearSearchBtn.classList.add('hidden');
            }
            applyFiltersAndRender();
        });

        // Clear Search
        elements.clearSearchBtn.addEventListener('click', () => {
            elements.searchInput.value = '';
            state.searchQuery = '';
            elements.clearSearchBtn.classList.add('hidden');
            applyFiltersAndRender();
        });

        // Category Filter Pills
        elements.filterPills.forEach(pill => {
            pill.addEventListener('click', () => {
                elements.filterPills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                state.activeFilter = pill.getAttribute('data-type');
                applyFiltersAndRender();
            });
        });

        // Modal Close
        elements.closeModalBtn.addEventListener('click', closeModal);
        elements.tweetModal.addEventListener('click', (e) => {
            if (e.target === elements.tweetModal) closeModal();
        });

        // Character counter update
        elements.tweetTextarea.addEventListener('input', updateCharCounter);

        // Copy Text
        elements.copyBtn.addEventListener('click', copyTweetText);

        // Share on X / Twitter
        elements.tweetSubmitBtn.addEventListener('click', shareOnTwitter);
    }

    // API interaction
    async function fetchReleases() {
        setLoadingState(true);
        try {
            const response = await fetch('/api/releases');
            if (!response.ok) throw new Error('Network response was not ok');
            const result = await response.json();
            
            if (result.status === 'success') {
                state.releases = result.data;
                state.filteredReleases = [...state.releases];
                
                // Show cache indicator if relevant
                if (result.source === 'cache') {
                    elements.cacheIndicator.classList.remove('hidden');
                } else {
                    elements.cacheIndicator.classList.add('hidden');
                }
                
                applyFiltersAndRender();
            } else {
                showError(result.message || 'Failed to fetch release notes.');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            showError('Unable to fetch latest release notes. Please check connection and try again.');
        } finally {
            setLoadingState(false);
        }
    }

    function setLoadingState(isLoading) {
        if (isLoading) {
            elements.refreshBtn.disabled = true;
            elements.btnSpinner.classList.remove('hidden');
            elements.btnText.textContent = 'Refreshing...';
            renderSkeletons();
        } else {
            elements.refreshBtn.disabled = false;
            elements.btnSpinner.classList.add('hidden');
            elements.btnText.textContent = 'Refresh Feed';
        }
    }

    function renderSkeletons() {
        elements.releasesContainer.innerHTML = `
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
        `;
    }

    function showError(message) {
        elements.releasesContainer.innerHTML = `
            <div class="release-card" style="border-color: var(--tag-issue); text-align: center; padding: 3rem 1.5rem;">
                <div style="font-size: 2.5rem; margin-bottom: 1rem;">⚠️</div>
                <h3 style="margin-bottom: 0.5rem; color: var(--tag-issue);">Something went wrong</h3>
                <p style="color: var(--text-secondary); max-width: 500px; margin: 0 auto 1.5rem;">${message}</p>
                <button class="btn btn-primary" onclick="window.location.reload()">Retry</button>
            </div>
        `;
        elements.statsInfo.textContent = 'Failed to load feed.';
    }

    // Filter Logic
    function applyFiltersAndRender() {
        state.filteredReleases = state.releases.filter(release => {
            // Filter by Tag Type
            const matchesType = state.activeFilter === 'all' || 
                release.type.toLowerCase() === state.activeFilter.toLowerCase();
            
            // Filter by Search Query
            const matchesSearch = !state.searchQuery || 
                release.date.toLowerCase().includes(state.searchQuery) ||
                release.type.toLowerCase().includes(state.searchQuery) ||
                release.text.toLowerCase().includes(state.searchQuery);
                
            return matchesType && matchesSearch;
        });

        renderReleases();
        updateStats();
    }

    function updateStats() {
        const count = state.filteredReleases.length;
        const total = state.releases.length;
        if (state.searchQuery || state.activeFilter !== 'all') {
            elements.statsInfo.textContent = `Showing ${count} of ${total} updates matching filters.`;
        } else {
            elements.statsInfo.textContent = `Displaying ${count} updates.`;
        }
    }

    // Render Release Cards
    function renderReleases() {
        if (state.filteredReleases.length === 0) {
            elements.releasesContainer.innerHTML = `
                <div class="release-card" style="text-align: center; padding: 4rem 2rem; border-color: rgba(255,255,255,0.04);">
                    <div style="font-size: 2.5rem; color: var(--text-muted); margin-bottom: 1rem;">🔍</div>
                    <h3 style="margin-bottom: 0.5rem; font-weight: 700;">No updates found</h3>
                    <p style="color: var(--text-muted); max-width: 400px; margin: 0 auto;">Try clearing search or selecting a different category filter.</p>
                </div>
            `;
            return;
        }

        elements.releasesContainer.innerHTML = state.filteredReleases.map(release => {
            const cleanType = release.type.replace(/[^a-zA-Z]/g, ''); // alphanumeric tag type for css classes
            const lowerType = release.type.toLowerCase();
            
            // Map icon or custom styles for specific tags
            let badgeClass = 'tag-general';
            if (lowerType === 'feature') badgeClass = 'tag-feature';
            else if (lowerType === 'announcement') badgeClass = 'tag-announcement';
            else if (lowerType === 'deprecation') badgeClass = 'tag-deprecation';
            else if (lowerType === 'issue') badgeClass = 'tag-issue';

            return `
                <article class="release-card" data-type="${release.type}" id="card-${release.id}">
                    <div class="card-header">
                        <div class="card-meta">
                            <span class="type-tag ${badgeClass}">${release.type}</span>
                            <time class="card-date" datetime="${release.updated}">${release.date}</time>
                        </div>
                        <div class="card-tweet-action">
                            <button class="tweet-trigger-btn" data-id="${release.id}" title="Draft tweet about this update">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        ${release.html}
                    </div>
                </article>
            `;
        }).join('');

        // Wire up Tweet buttons
        document.querySelectorAll('.tweet-trigger-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const releaseId = button.getAttribute('data-id');
                const selected = state.releases.find(r => r.id === releaseId);
                if (selected) {
                    openTweetModal(selected);
                }
            });
        });
    }

    // Modal & Tweet Logic
    function openTweetModal(release) {
        state.selectedRelease = release;
        
        // Setup details
        elements.modalDate.textContent = release.date;
        elements.modalBadge.textContent = release.type;
        elements.modalBadge.className = 'preview-badge'; // reset classes
        
        const lowerType = release.type.toLowerCase();
        let badgeClass = 'tag-general';
        if (lowerType === 'feature') badgeClass = 'tag-feature';
        else if (lowerType === 'announcement') badgeClass = 'tag-announcement';
        else if (lowerType === 'deprecation') badgeClass = 'tag-deprecation';
        else if (lowerType === 'issue') badgeClass = 'tag-issue';
        elements.modalBadge.classList.add(badgeClass);
        
        elements.modalReleaseText.textContent = release.text;
        
        // Draft default tweet text
        const snippetLimit = 160;
        let snippet = release.text;
        if (snippet.length > snippetLimit) {
            snippet = snippet.substring(0, snippetLimit) + '...';
        }
        
        const defaultTweet = `🚀 BigQuery Update (${release.date}):\n\n[${release.type}] ${snippet}\n\nRead more details in Google Cloud docs. #BigQuery #GoogleCloud`;
        
        elements.tweetTextarea.value = defaultTweet;
        
        // Reveal Modal
        elements.tweetModal.classList.remove('hidden');
        elements.tweetModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Lock background scrolling
        
        // Focus textarea and trigger initial character count
        elements.tweetTextarea.focus();
        updateCharCounter();
    }

    function closeModal() {
        elements.tweetModal.classList.add('hidden');
        elements.tweetModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = ''; // Restore scrolling
        state.selectedRelease = null;
    }

    function updateCharCounter() {
        const text = elements.tweetTextarea.value;
        const len = text.length;
        elements.charCount.textContent = `${len} / 280`;

        // Circular progress ring calculation
        const limit = 280;
        const percentage = Math.min(len / limit, 1);
        const offset = RING_CIRCUMFERENCE - (percentage * RING_CIRCUMFERENCE);
        elements.progressCircle.style.strokeDashoffset = offset;

        // Visual alerts based on lengths
        if (len > limit) {
            elements.progressCircle.style.stroke = 'var(--tag-issue)';
            elements.charCount.style.color = 'var(--tag-issue)';
            elements.tweetWarning.classList.remove('hidden');
            elements.tweetSubmitBtn.disabled = true;
            elements.tweetSubmitBtn.style.opacity = '0.5';
        } else if (len > 240) {
            elements.progressCircle.style.stroke = 'var(--tag-announcement)';
            elements.charCount.style.color = 'var(--tag-announcement)';
            elements.tweetWarning.classList.add('hidden');
            elements.tweetSubmitBtn.disabled = false;
            elements.tweetSubmitBtn.style.opacity = '1';
        } else {
            elements.progressCircle.style.stroke = 'var(--primary)';
            elements.charCount.style.color = 'var(--text-secondary)';
            elements.tweetWarning.classList.add('hidden');
            elements.tweetSubmitBtn.disabled = false;
            elements.tweetSubmitBtn.style.opacity = '1';
        }
    }

    async function copyTweetText() {
        const text = elements.tweetTextarea.value;
        try {
            await navigator.clipboard.writeText(text);
            
            // Feedback UI flash
            const originalText = elements.copyBtn.querySelector('span').textContent;
            elements.copyBtn.querySelector('span').textContent = 'Copied!';
            elements.copyBtn.style.borderColor = 'var(--tag-feature)';
            elements.copyBtn.style.color = 'var(--tag-feature)';
            
            setTimeout(() => {
                elements.copyBtn.querySelector('span').textContent = originalText;
                elements.copyBtn.style.borderColor = '';
                elements.copyBtn.style.color = '';
            }, 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy text. Please select and copy manually.');
        }
    }

    function shareOnTwitter() {
        const text = elements.tweetTextarea.value;
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeModal();
    }
});
