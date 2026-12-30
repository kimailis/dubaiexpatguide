import Modal from './Modal';
import React from 'react';
import { Scale, Landmark, Shield, MessageSquare, Building2, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type FooterModalType = 'tax' | 'land' | 'corporate' | 'contact' | 'accessibility' | 'privacy';

interface FooterModalProps {
  type: FooterModalType;
  onClose: () => void;
}

export default function FooterModal({ type, onClose }: FooterModalProps) {
  const { t } = useTranslation();

  const MODAL_CONTENT: Record<FooterModalType, { title: string; icon: React.ReactNode; renderContent: () => React.ReactNode }> = {
    tax: {
      title: t('app_tax_guidelines'),
      icon: <Scale className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <a lang="en" className="underline" href="https://tax.gov.ae/" target="_blank" rel="noopener noreferrer">UAE Federal Tax Authority</a>
          <p>{t('tax_note')}</p>
          <p>{t('modal_sourced')}</p>
        </div>
      ),
    },
    land: {
      title: t('app_land_register'),
      icon: <Landmark className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_setup_dld_body', 'The Dubai Land Department (DLD) provides a highly digitized, secure, and transparent registry system for all real estate transactions across the Emirate.')}</p>
          
          <h3 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_rera', 'The Real Estate Regulatory Agency (RERA)')}</h3>
          <p>{t('footer_setup_rera_body', 'Operating under the DLD, RERA sets policies, regulates the market, and licenses real estate agents (who must carry a valid RERA ID), ensuring consumer protection.')}</p>
          
          <h3 lang="en" className="font-serif font-bold text-ink text-lg pb-2">Title Deeds & Oqood</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li>{t('footer_setup_dld_b1', 'The official proof of ownership for completed (ready) properties.')}</li>
            <li>{t('footer_setup_dld_b2', 'The official registration for off-plan properties (under construction) to secure buyer rights.')}</li>
          </ul>
          
          <div className="bg-wash p-4 rounded-xl border border-rule mt-6">
            <p className="mb-3 font-semibold text-accent">{t('footer_setup_dld')}</p>
            <a lang="en" href="https://dubailand.gov.ae/en/" target="_blank" rel="noopener noreferrer" className="inline-block bg-accent hover:bg-accent transition-colors text-paper font-bold py-2 px-4 rounded-lg text-sm">
              Dubai Land Department ↗
            </a>
          </div>
        </div>
      ),
    },
    corporate: {
      title: t('app_corp_licensing'),
      icon: <Building2 className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_setup_intro', 'Dubai offers two primary jurisdictions for corporate structuring: Mainland and Free Zone. Each serves distinct operational goals.')}</p>
          
          <h3 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_mainland', 'Mainland (DED)')}</h3>
          <p>{t('footer_setup_mainland_body', 'Regulated by the Department of Economy and Tourism (DET), Mainland companies can trade directly anywhere in the UAE market without restrictions. Recent legal changes allow 100% foreign ownership for most commercial and industrial activities.')}</p>
          
          <h3 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_freezone', 'Free Zones')}</h3>
          <p>{t('footer_setup_freezone_body', 'Free zones (e.g., DMCC, DIFC, JAFZA) cater specifically to international business, offering 100% foreign ownership without DET intervention, dedicated infrastructure, and industry-specific networking. However, to trade physical goods locally, a local distributor is usually needed.')}</p>
  
          <h3 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_steps', 'Key Steps')}</h3>
          <ul className="list-decimal pl-5 space-y-2">
            <li>{t('footer_setup_s1', 'Select business activity & jurisdiction.')}</li>
            <li>{t('footer_setup_s2', 'Register trade name & apply for initial approval.')}</li>
            <li>{t('footer_setup_s3', 'Draft Memorandum of Association (MOA).')}</li>
            <li>{t('footer_setup_s4', 'Lease an office space (Ejari) or flexible desk.')}</li>
            <li>{t('footer_setup_s5', 'Pay fees & collect the Trade License.')}</li>
          </ul>
        </div>
      ),
    },
    contact: {
      title: t('app_contact'),
      icon: <MessageSquare className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed text-center flex flex-col items-center">
          <p className="text-lg text-ink">{t('footer_privacy_contact', 'We will be happy to contact you or assist with any inquiries regarding expat life, property sourcing, or corporate setups in Dubai.')}</p>
          
          <div className="bg-paper border border-rule p-5 rounded-xl mt-4 max-w-sm w-full">
            <a href="mailto:contact@dubaiexpatguide.com" className="font-semibold text-accent underline transition-all">
              contact@dubaiexpatguide.com
            </a>
          </div>
        </div>
      ),
    },
    accessibility: {
      title: t('app_accessibility'),
      icon: <Eye className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_accessibility_body')}</p>
          <h3 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_accessibility_measures')}</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li>{t('footer_accessibility_m1')}</li>
            <li>{t('footer_accessibility_m2')}</li>
            <li>{t('footer_accessibility_m3')}</li>
            <li>{t('footer_accessibility_m4')}</li>
          </ul>
          <p>{t('footer_accessibility_contact')} <a className="underline" href="mailto:contact@dubaiexpatguide.com">contact@dubaiexpatguide.com</a></p>
        </div>
      ),
    },
    privacy: {
      title: t('app_privacy'),
      icon: <Shield className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_privacy_body')}</p>
          <h3 lang="en" className="font-serif font-bold text-ink text-lg pb-2">Limitations of Liability</h3>
          <p>{t('footer_tcs_body', 'The information provided on this website is for general informational purposes only... ')}</p>
        </div>
      ),
    },
  };

  const content = MODAL_CONTENT[type];

  return (
    <Modal label={content.title} onClose={onClose}>
      <header className="footer-heading">
        {content.icon}
        <h2>{content.title}</h2>
      </header>
      <div tabIndex={0} role="region" aria-label={content.title} className="information-body">
        {content.renderContent()}
      </div>
    </Modal>
  );
}
