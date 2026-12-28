import { DomUtils, parseDocument } from 'htmlparser2';
import type { Source } from './collector';

export const employerBoards: Source[] = [
  { name: 'Delivery Hero', board: 'DeliveryHero', platform: 'smartrecruiters' },
  { name: 'Accor', board: 'AccorHotel', platform: 'smartrecruiters' },
  { name: 'AECOM', board: 'AECOM2', platform: 'smartrecruiters' },
  { name: 'Ghobash Group', board: 'GhobashGroup', platform: 'smartrecruiters' },
];

export function postings(board: string) {
  return 'https://api.smartrecruiters.com/v1/companies/' + board + '/postings';
}

export function smartJobs(board: string, body: string) {
  const jobs = JSON.parse(body)?.content;
  if (!Array.isArray(jobs) || jobs.length > 50) throw new Error('Unexpected jobs response');
  return jobs.flatMap(job => {
    if (job?.company?.identifier !== board || job.visibility !== 'PUBLIC' || !job.defaultJobAd
      || job.location?.country !== 'ae' || job.location.city?.trim().toLowerCase() !== 'dubai'
      || typeof job.id !== 'string' || !/^\d{15}$/.test(job.id) || job.ref !== postings(board) + '/' + job.id
      || !Number.isFinite(Date.parse(job.releasedDate))) return [];
    const deadline = Date.parse(job.releasedDate) + 30 * 86400_000;
    return [{ title: job.name, updated_at: job.releasedDate, location: { name: 'Dubai' },
      application_deadline: new Date(deadline).toISOString(),
      absolute_url: 'https://jobs.smartrecruiters.com/' + board + '/' + job.id }];
  });
}

export function matchesJob(html: string, title: string, smart: boolean) {
  const node = DomUtils.findOne(el => el.name === 'title', parseDocument(html).children);
  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!node) return false;
  const pageTitle = normalize(DomUtils.textContent(node));
  return smart ? pageTitle.endsWith(normalize(title) + ' | smartrecruiters')
    : pageTitle.includes('job application for ' + normalize(title) + ' at ');
}
