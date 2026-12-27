import Modal from './Modal';
import React from 'react';
import { motion } from 'motion/react';
import { X, Scale, Landmark, Shield, MessageSquare, Phone, Building2, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type FooterModalType = 'tax' | 'land' | 'corporate' | 'contact' | 'accessibility' | 'privacy';

interface FooterModalProps {
  type: FooterModalType;
  onClose: () => void;
}

export default function FooterModal({ type, onClose }: FooterModalProps) {
  const { t } = useTranslation();

  const MODAL_CONTENT: Record<FooterModalType, { title: string; subtitle: string; icon: React.ReactNode; renderContent: () => React.ReactNode }> = {
    tax: {
      title: t('app_tax_guidelines'),
      subtitle: t('curated'),
      icon: <Scale className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <a className="underline" href="https://tax.gov.ae/" target="_blank" rel="noopener noreferrer">UAE Federal Tax Authority</a>
          <p>{t('tax_note')}</p>
          <p>{t('modal_sourced')}</p>
        </div>
      ),
    },
    land: {
      title: 'Land Register & DLD Portal',
      subtitle: 'Dubai Land Department (DLD) Information',
      icon: <Landmark className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_setup_dld_body', 'The Dubai Land Department (DLD) provides a highly digitized, secure, and transparent registry system for all real estate transactions across the Emirate.')}</p>
          
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_rera', 'The Real Estate Regulatory Agency (RERA)')}</h4>
          <p>{t('footer_setup_rera_body', 'Operating under the DLD, RERA sets policies, regulates the market, and licenses real estate agents (who must carry a valid RERA ID), ensuring consumer protection.')}</p>
          
          <h4 className="font-serif font-bold text-ink text-lg pb-2">Title Deeds & Oqood</h4>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Title Deed:</strong> {t('footer_setup_dld_b1', 'The official proof of ownership for completed (ready) properties.')}</li>
            <li><strong>Oqood:</strong> {t('footer_setup_dld_b2', 'The official registration for off-plan properties (under construction) to secure buyer rights.')}</li>
          </ul>
          
          <div className="bg-wash p-4 rounded-xl border border-rule mt-6">
            <p className="mb-3 font-semibold text-accent">{t('Official_Portal', 'Official portal')}</p>
            <a href="https://dubailand.gov.ae/" target="_blank" rel="noopener noreferrer" className="inline-block bg-accent hover:bg-accent transition-colors text-paper font-bold py-2 px-4 rounded-lg text-sm">
              Visit Dubai Land Department Website
            </a>
          </div>
        </div>
      ),
    },
    corporate: {
      title: 'Corporate Licensing & Management',
      subtitle: 'Establishing Commercial Entities in Dubai',
      icon: <Building2 className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_setup_intro', 'Dubai offers two primary jurisdictions for corporate structuring: Mainland and Free Zone. Each serves distinct operational goals.')}</p>
          
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_mainland', 'Mainland (DED)')}</h4>
          <p>{t('footer_setup_mainland_body', 'Regulated by the Department of Economy and Tourism (DET), Mainland companies can trade directly anywhere in the UAE market without restrictions. Recent legal changes allow 100% foreign ownership for most commercial and industrial activities.')}</p>
          
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_freezone', 'Free Zones')}</h4>
          <p>{t('footer_setup_freezone_body', 'Free zones (e.g., DMCC, DIFC, JAFZA) cater specifically to international business, offering 100% foreign ownership without DET intervention, dedicated infrastructure, and industry-specific networking. However, to trade physical goods locally, a local distributor is usually needed.')}</p>
  
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_setup_steps', 'Key Steps')}</h4>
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
      title: 'Contact Us',
      subtitle: 'We are here to assist your residential transition',
      icon: <MessageSquare className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-wash rounded-full flex items-center justify-center text-accent mb-2 shadow-inner border border-rule">
            <Phone className="w-8 h-8" />
          </div>
          <p className="text-lg text-ink">{t('footer_privacy_contact', 'We will be happy to contact you or assist with any inquiries regarding expat life, property sourcing, or corporate setups in Dubai.')}</p>
          
          <div className="bg-paper border border-rule p-5 rounded-xl mt-4 max-w-sm w-full">
            <p className="text-sm font-bold text-muted uppercase tracking-wider mb-2">Direct Email</p>
            <a href="mailto:contact@dubaiexpatguide.com" className="font-mono font-bold text-accent text-lg hover:underline transition-all">
              contact@dubaiexpatguide.com
            </a>
          </div>
        </div>
      ),
    },
    accessibility: {
      title: 'Accessibility Policy',
      subtitle: 'Committed to a barrier-free experience',
      icon: <Eye className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <p>{t('footer_accessibility_body', 'Dubai Expat Guide is committed to ensuring digital accessibility...')}</p>
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('footer_accessibility_measures', 'Measures to support accessibility')}</h4>
          <ul className="list-disc pl-5 space-y-2">
            <li>{t('footer_accessibility_m1', 'Integrating accessibility into our procurement practices.')}</li>
            <li>{t('footer_accessibility_m2', 'Providing continual accessibility training for our staff.')}</li>
            <li>{t('footer_accessibility_m3', 'Including accessibility throughout our internal policies.')}</li>
            <li>{t('footer_accessibility_m4', 'Adopting high-contrast, scalable visual representations.')}</li>
          </ul>
          <p>{t('footer_accessibility_contact', 'If you experience any difficulty accessing our content, please send us a message via our Contact Us channel, and we will work to provide you with the information you need in a suitable format.')}</p>
        </div>
      ),
    },
    privacy: {
      title: 'Legal & Privacy Policy',
      subtitle: 'Terms of Use and Data Privacy',
      icon: <Shield className="w-5 h-5" />,
      renderContent: () => (
        <div className="space-y-6 text-muted leading-relaxed">
          <h4 className="font-serif font-bold text-ink text-lg pb-2">{t('app_privacy')}</h4>
          <p>{t('footer_privacy_body')}</p>
          <h4 className="font-serif font-bold text-ink text-lg pb-2">Limitations of Liability</h4>
          <p>{t('footer_tcs_body', 'The information provided on this website is for general informational purposes only... ')}</p>
        </div>
      ),
    },
  };

  const content = MODAL_CONTENT[type];

  return (
    <Modal label={content.title} onClose={onClose}>
      {/* Blurred Backdrop */}
      <div
        className="fixed inset-0 bg-[#24211D]/60 backdrop-blur-md transition-opacity cursor-pointer animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative bg-surface border border-rule rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col z-10 text-ink overflow-hidden"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-surface/80 backdrop-blur-md hover:bg-paper/90 border border-rule text-muted hover:text-ink flex items-center justify-center transition-all cursor-pointer"
          aria-label={t('close')}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="bg-paper p-5 sm:p-7 flex items-center gap-4 shrink-0">
          <div className="w-12 h-12 rounded-xl bg-surface border border-rule flex items-center justify-center text-accent">
            {content.icon}
          </div>
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink">{content.title}</h2>
            <p className="text-xs sm:text-sm font-mono text-muted uppercase tracking-wider font-bold mt-1">{content.subtitle}</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-7 overflow-y-auto bg-surface flex-grow">
          {content.renderContent()}
        </div>
      </motion.div>
    </Modal>
  );
}
