import {APPLICATION_TOPICS, applicationSchema, buildWhatsAppHandoffUrl} from './routing';
import regions from '../data/regions.json';

import type {ApplicationInput, RegionalPsychologist} from './routing';

export interface ApplicationReceipt {
  referenceCode: string;
  psychologist: RegionalPsychologist;
  whatsappUrl: string;
  telUrl: string;
  automatic: boolean;
}

export async function listRegionalPsychologists(): Promise<{
  psychologists: RegionalPsychologist[];
  automatic: boolean;
}> {
  if (import.meta.env.MODE === 'github-pages') {
    return {psychologists: regions, automatic: false};
  }
  const response = await fetch('/api/regions');
  if (!response.ok) return {psychologists: [], automatic: false};
  return response.json();
}

export async function submitPsychologistApplication(data: ApplicationInput & {consent: boolean}): Promise<ApplicationReceipt> {
  if (import.meta.env.MODE === 'github-pages') {
    const parsed = applicationSchema.safeParse(data);
    const psychologist = regions.find(item => item.region_code === data.regionCode && item.whatsapp_number);
    const topic = APPLICATION_TOPICS.find(item => item.id === data.topic);
    if (!parsed.success || !data.consent || !psychologist || !topic) {
      throw new Error(data.language === 'kk' ? 'Өтініш деректерін тексеріңіз.' : 'Проверьте данные заявки.');
    }
    const referenceCode = 'PK-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const whatsappUrl = buildWhatsAppHandoffUrl({
      ...parsed.data, psychologist, referenceCode, topicLabel: topic[data.language]
    });
    return {referenceCode, psychologist, whatsappUrl, telUrl: 'tel:+' + psychologist.whatsapp_number, automatic: false};
  }
  const response = await fetch('/api/consultation', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    throw new Error(data.language === 'kk'
      ? 'Өтінішті өңдеу мүмкін болмады. Кейінірек қайта көріңіз.'
      : 'Не удалось обработать заявку. Попробуйте позже.');
  }
  return response.json();
}
