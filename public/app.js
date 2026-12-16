
(() => {
  const config = window.UMA_CONFIG || {};
  const $ = (selector, root = document) => root.querySelector(selector);

  document.querySelectorAll('[data-link="discord"]').forEach(link => {
    link.href = config.discordInvite || '#';
    if (!config.discordInvite || config.discordInvite.includes('REPLACE_ME')) {
      link.addEventListener('click', event => {
        event.preventDefault();
        showNotice('Discord invite coming soon', 'The community invite link has not been configured yet.');
      });
    }
  });

  document.querySelectorAll('[data-link="kofi"]').forEach(link => {
    link.href = config.kofiUrl || '#';
    if (!config.kofiUrl || config.kofiUrl.includes('REPLACE_ME')) {
      link.addEventListener('click', event => {
        event.preventDefault();
        showNotice('Ko-fi link coming soon', 'The support link has not been configured yet.');
      });
    }
  });

  const DOWNLOAD_PATH = './public/downloads/umaLauncher-Setup-0.2.0.exe';
  const apiBase = (config.apiBaseUrl || '').replace(/\/$/, '');
  document.querySelectorAll('[data-download]').forEach(link => {
    link.href = config.downloadUrl || (apiBase ? `${apiBase}/download` : DOWNLOAD_PATH);
  });

  const modal = $('#repo-modal');
  const openModal = () => {
    modal.classList.add('visible');
    modal.setAttribute('aria-hidden', 'false');
    $('#modal-close').focus();
  };

  const closeModal = () => {
    modal.classList.remove('visible');
    modal.setAttribute('aria-hidden', 'true');
    $('#github-button').focus();
  };

  $('#github-button').addEventListener('click', openModal);
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-ok').addEventListener('click', closeModal);

  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('visible')) closeModal();
  });

  const menu = $('.mobile-menu');

  menu.addEventListener('click', () => {
    const expanded = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!expanded));
    $('.nav-links').classList.toggle('open', !expanded);
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      $('.nav-links').classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    });
  });

  function showNotice(title, message) {
    const box = document.createElement('div');
    box.className = 'notice-toast';

    const heading = document.createElement('strong');
    heading.textContent = title;

    const body = document.createElement('span');
    body.textContent = message;

    box.append(heading, body);
    document.body.append(box);

    requestAnimationFrame(() => box.classList.add('show'));

    setTimeout(() => {
      box.classList.remove('show');
      setTimeout(() => box.remove(), 250);
    }, 3600);
  }

  // Developers
  const developerGrid = $('#developer-grid');
  const developers = Array.isArray(config.developers) ? config.developers : [];

  if (!developers.length) {
    const empty = document.createElement('article');
    empty.className = 'developer-empty';
    empty.innerHTML = '<div class="empty-avatar">✳</div><div><strong>The team page is getting ready.</strong><p>Developer introductions will appear here soon. For now, come meet us in the Discord community.</p></div>';
    developerGrid.append(empty);
  } else {
    developers.forEach(dev => {
      const card = document.createElement('article');
      card.className = 'developer-card';

      const avatar = document.createElement('div');
      avatar.className = 'developer-avatar';

      if (dev.avatar) {
        const img = document.createElement('img');
        img.src = dev.avatar;
        img.alt = '';
        avatar.append(img);
      } else {
        avatar.textContent = '✳';
      }

      const name = document.createElement('h3');
      name.textContent = dev.name || 'Team member';

      const role = document.createElement('span');
      role.className = 'developer-role';
      role.textContent = dev.role || 'Developer';

      const bio = document.createElement('p');
      bio.textContent = dev.bio || '';

      const details = document.createElement('div');
      details.className = 'developer-details';
      details.append(name, role, bio);

      card.append(avatar, details);

      if (dev.github) {
        const a = document.createElement('a');
        a.href = dev.github;
        a.target = '_blank';
        a.rel = 'noreferrer';
        a.className = 'developer-link';
        a.textContent = 'GitHub ↗';
        card.append(a);
      }

      developerGrid.append(card);
    });
  }

  // Changelog
  const list = $('#changelog-list');
  const status = $('#updates-status');
  const refreshButton = $('#refresh-updates');

  const apiUrl = (config.apiBaseUrl || '').replace(/\/$/, '') + '/api/changelogs';
  const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  const VISIBLE_MESSAGES = 2;
  let allMessages = [];
  let expanded = false;

  function renderMessage(message) {
    const article = document.createElement('article');
    article.className = 'changelog-card';

    const meta = document.createElement('div');
    meta.className = 'changelog-meta';

    const avatar = document.createElement('div');
    avatar.className = 'author-avatar';

    if (message.author?.avatar) {
      const img = document.createElement('img');
      img.src = message.author.avatar;
      img.alt = '';
      avatar.append(img);
    } else {
      avatar.textContent = (message.author?.name || 'U').slice(0, 1).toUpperCase();
    }

    const author = document.createElement('span');
    author.className = 'author-name';
    author.textContent = message.author?.name || 'umaLauncher team';

    const date = document.createElement('time');
    date.dateTime = message.timestamp || '';
    date.textContent = message.timestamp
      ? dateFormatter.format(new Date(message.timestamp))
      : '';

    meta.append(avatar, author, document.createTextNode('·'), date);

    const body = document.createElement('div');
    body.className = 'changelog-body';
    body.textContent = message.content || '';

    article.append(meta, body);

    (message.attachments || [])
      .filter(item =>
        item.contentType?.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp)$/i.test(item.url || '')
      )
      .forEach(item => {
        const img = document.createElement('img');
        img.className = 'changelog-image';
        img.src = item.url;
        img.alt = item.name || 'Discord update image';
        img.loading = 'lazy';
        article.append(img);
      });

    if (message.url) {
      const source = document.createElement('a');
      source.href = message.url;
      source.target = '_blank';
      source.rel = 'noreferrer';
      source.className = 'source-link';
      source.textContent = 'View in Discord ↗';
      article.append(source);
    }

    return article;
  }

  function renderChangelogs() {
    list.replaceChildren();

    const visibleMessages = expanded
      ? allMessages
      : allMessages.slice(0, VISIBLE_MESSAGES);

    visibleMessages.forEach(message => {
      list.append(renderMessage(message));
    });

    // Only show the expand button when there are more than two messages.
    let toggle = $('#changelog-toggle');

    if (allMessages.length > VISIBLE_MESSAGES) {
      if (!toggle) {
        toggle = document.createElement('button');
        toggle.id = 'changelog-toggle';
        toggle.className = 'changelog-toggle';
        toggle.type = 'button';

        toggle.addEventListener('click', () => {
          expanded = !expanded;
          renderChangelogs();

          if (!expanded) {
            $('#updates').scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }

      toggle.innerHTML = expanded
        ? 'Show less <span aria-hidden="true">↑</span>'
        : 'View entire changelog <span aria-hidden="true">↓</span>';

      list.append(toggle);
    } else if (toggle) {
      toggle.remove();
    }
  }

  async function loadChangelogs() {
    if (!config.apiBaseUrl) {
      list.innerHTML = '<div class="empty-updates"><div class="empty-symbol">✳</div><h3>The notice board is waiting.</h3><p>Discord updates will appear here once the changelog service is connected.</p><span class="setup-hint">Add your Railway API URL in <code>public/config.js</code>.</span></div>';
      status.textContent = 'Discord integration not configured yet.';
      return;
    }

    refreshButton.disabled = true;
    refreshButton.textContent = 'Refreshing…';

    try {
      const response = await fetch(apiUrl, {
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`The update service returned ${response.status}.`);
      }

      const data = await response.json();

      if (!Array.isArray(data.messages) || !data.messages.length) {
        allMessages = [];
        expanded = false;

        list.innerHTML = '<div class="empty-updates"><div class="empty-symbol">♡</div><h3>All caught up.</h3><p>There are no updates to show right now. Check back after the next announcement!</p></div>';
      } else {
        allMessages = data.messages;
        expanded = false;
        renderChangelogs();
      }

      status.textContent = data.cached
        ? 'Showing recently synced Discord updates.'
        : 'Just synced from Discord.';

    } catch (error) {
      console.error('Failed to load changelogs:', error);

      allMessages = [];
      expanded = false;

      list.innerHTML = '<div class="empty-updates error-state"><div class="empty-symbol">…</div><h3>Could not reach the notice board.</h3><p>Discord updates are temporarily unavailable. Please try again in a little while.</p></div>';

      status.textContent = 'Unable to sync updates.';
    } finally {
      refreshButton.disabled = false;
      refreshButton.innerHTML = 'Refresh updates <span aria-hidden="true">↻</span>';
    }
  }

  refreshButton.addEventListener('click', loadChangelogs);
  loadChangelogs();

  // Reveal animations
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  // Navigation highlighting
  const sections = ['home', 'updates', 'download', 'developers']
    .map(id => document.getElementById(id));

  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        document.querySelectorAll('.nav-link').forEach(link => {
          link.classList.toggle(
            'active',
            link.getAttribute('href') === `#${entry.target.id}`
          );
        });
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });

  sections.forEach(section => navObserver.observe(section));
})();
