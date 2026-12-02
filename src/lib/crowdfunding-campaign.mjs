const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
export const MAX_UNDATED_AGE = 3 * DAY;
export const CAMPFIRE_CLOSED_LABEL = /募集終了|受付終了|終了しました|残り\s*終了/;

export function identifyProject(platform, sourceUrl) {
  const url = URL.canParse(sourceUrl) ? new URL(sourceUrl) : null;
  if (platform === 'campfire' && /^(www\.)?camp-fire\.jp$/.test(url?.hostname ?? '')) {
    const id = url.pathname.match(/^\/projects\/(\d+)(?:\/|$)/)?.[1];
    if (id) return { id, url: `https://camp-fire.jp/projects/${id}/view` };
  }
  if (platform === 'kickstarter' && /^(www\.)?(kicktraq|kickstarter)\.com$/.test(url?.hostname ?? '')) {
    const id = url.pathname.match(/^\/projects\/([^/]+\/[^/]+)(?:\/|$)/)?.[1];
    if (id) return { id, url: `https://www.kicktraq.com/projects/${id}/` };
  }
  return { id: sourceUrl, url: sourceUrl };
}

export function campaignHasEnded(project, now = Date.now()) {
  if (project.project_status === 'ended') return true;
  if (project.end_at) return Date.parse(project.end_at) <= now;

  const raw = project.raw_payload;
  if (project.platform === 'campfire' && raw?.list_text) {
    const text = raw.list_text.normalize('NFKC');
    if (CAMPFIRE_CLOSED_LABEL.test(text)) return true;
    const remaining = text.match(/残り\s*(\d+)\s*(日|時間|分)/);
    if (remaining) {
      const unit = remaining[2] === '日' ? DAY : remaining[2] === '時間' ? HOUR : HOUR / 60;
      // The displayed countdown rounds down. Wait a full extra unit before marking it ended.
      return Date.parse(project.last_seen_at) + (Number(remaining[1]) + 1) * unit <= now;
    }
  }
  if (project.platform === 'kickstarter' && raw?.campaign_dates) {
    const end = raw.campaign_dates.match(/(?:->|→)\s*([A-Za-z]+)\s+(\d+)(?:st|nd|rd|th)?\s*\((\d{4})\)/i);
    // The source supplies a calendar date without a timezone.
    if (end) return Date.parse(`${end[1]} ${end[2]}, ${end[3]} 00:00 UTC`) + DAY + 12 * HOUR <= now;
  }
  return false;
}

export function visibleActiveCampaigns(projects, now = Date.now()) {
  const seen = new Set();
  return projects.filter((project) => {
    if (project.raw_payload?.duplicate_of || project.project_status !== 'active' || campaignHasEnded(project, now)) {
      return false;
    }
    if (!project.end_at && !(Date.parse(project.last_seen_at) >= now - MAX_UNDATED_AGE)) return false;
    const key = `${project.platform}/${identifyProject(project.platform, project.source_url).id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
