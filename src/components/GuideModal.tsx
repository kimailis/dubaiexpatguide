import Modal from './Modal';
import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  X, HeartPulse, GraduationCap, Car, Home, Scale, Lightbulb, ShoppingBag,
  ShieldPlus, Hospital, Book, Baby, FileText, Key, Bus, Coins,
  Users, Landmark, Monitor, Wine, Smartphone, AlertTriangle, Sun, Wifi,
  ShoppingCart, Store, Receipt, ChevronRight, MapPin, ExternalLink,
  Briefcase, Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GuideArticle } from '../guideData';

interface GuideModalProps {
  guide: GuideArticle;
  onClose: () => void;
}

const iconMap: Record<string, React.ReactNode> = {
  HeartPulse: <HeartPulse className="w-5 h-5" />,
  GraduationCap: <GraduationCap className="w-5 h-5" />,
  Car: <Car className="w-5 h-5" />,
  Home: <Home className="w-5 h-5" />,
  Scale: <Scale className="w-5 h-5" />,
  Lightbulb: <Lightbulb className="w-5 h-5" />,
  ShoppingBag: <ShoppingBag className="w-5 h-5" />,
  ShieldPlus: <ShieldPlus className="w-5 h-5" />,
  Hospital: <Hospital className="w-5 h-5" />,
  Book: <Book className="w-5 h-5" />,
  Baby: <Baby className="w-5 h-5" />,
  FileText: <FileText className="w-5 h-5" />,
  Key: <Key className="w-5 h-5" />,
  Bus: <Bus className="w-5 h-5" />,
  Coins: <Coins className="w-5 h-5" />,
  Users: <Users className="w-5 h-5" />,
  Landmark: <Landmark className="w-5 h-5" />,
  Monitor: <Monitor className="w-5 h-5" />,
  Wine: <Wine className="w-5 h-5" />,
  Smartphone: <Smartphone className="w-5 h-5" />,
  AlertTriangle: <AlertTriangle className="w-5 h-5" />,
  Sun: <Sun className="w-5 h-5" />,
  Wifi: <Wifi className="w-5 h-5" />,
  ShoppingCart: <ShoppingCart className="w-5 h-5" />,
  Store: <Store className="w-5 h-5" />,
  Receipt: <Receipt className="w-5 h-5" />,
  Briefcase: <Briefcase className="w-5 h-5" />,
  Search: <Search className="w-5 h-5" />
};

export default function GuideModal({ guide, onClose }: GuideModalProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(guide.tabs[0]?.id);
  const currentTabData = guide.tabs.find(t => t.id === activeTab);

  return (
    <Modal label={guide.title} onClose={onClose}>

      {/* Dimmed Background Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#24211D]/60 backdrop-blur-md transition-opacity cursor-pointer animate-fade-in"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative bg-surface border border-rule rounded-2xl shadow-2xl w-full max-w-6xl h-[88vh] md:h-[82vh] overflow-hidden z-10 text-ink"
      >
        <button
          onClick={onClose}
          id="close-guide-btn"
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-surface/80 backdrop-blur-md hover:bg-paper/90 border border-rule text-muted hover:text-ink flex items-center justify-center transition-all cursor-pointer"
          aria-label={t('close')}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-full h-full flex flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-64 md:overflow-y-auto bg-paper p-2.5 md:p-5 flex flex-col justify-between shrink-0">
          <div>
            <select className="md:hidden h-11 w-[calc(100%-3rem)] bg-surface border border-rule rounded-lg px-3"
              aria-label={t('topics')} value={activeTab}
              onChange={e => setActiveTab(e.target.value as typeof activeTab)}>
              {guide.tabs.map(tab => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
            </select>
            <p className="hidden md:block text-muted uppercase tracking-wider font-semibold text-xs mb-4">
              {t('topics')}
            </p>
            {/* Tab items list */}
            <nav className="hidden md:block md:space-y-1">
              {guide.tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 whitespace-nowrap md:whitespace-normal md:w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all text-left cursor-pointer ${
                      isActive
                        ? 'bg-wash text-ink font-bold'
                        : 'text-muted hover:text-ink hover:bg-wash'
                    }`}
                  >
                    <span className={isActive ? 'text-accent' : 'text-muted'}>
                      {iconMap[tab.icon] || <Lightbulb className="w-4 h-4" />}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

        </div>

        <div key={activeTab} tabIndex={0} role="region"
          aria-label={guide.tabs.find(tab => tab.id === activeTab)?.label}
          className="min-w-0 flex-grow p-4 sm:p-7 md:p-8 overflow-y-auto flex flex-col justify-between bg-surface">
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row justify-between gap-4 pb-5 mb-5 items-start sm:items-center pr-8">
              <div>

                <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
                  {guide.title}
                </h1>
                <p className="text-sm text-muted mt-1.5 italic">
                  "{guide.shortDescription}"
                </p>
              </div>

            </div>
            <p className="mb-5 text-sm text-muted">{t('modal_sourced')}</p>

            <AnimatePresence mode="wait">
              {currentTabData && (
                <motion.div
                  key={currentTabData.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-6"
                >
                  {currentTabData.sections.map((section, idx) => (
                    <div key={idx} className="overflow-hidden">

                      {section.imageUrl && (
                        <div className="w-full h-48 sm:h-56 bg-paper relative rounded-lg overflow-hidden mb-5">
                          <img
                            loading="lazy"
                            onError={event => { event.currentTarget.parentElement!.hidden = true; }}
                            src={section.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      <div className="pb-6">
                        <h2 className="font-serif font-bold text-2xl text-ink mb-3">
                          {section.heading}
                        </h2>

                        <p className="text-sm text-muted leading-relaxed mb-4">
                          {section.content}
                        </p>

                        {(section.address || section.link) && (
                          <div className="mb-4 flex flex-wrap items-center gap-3">
                            {section.address && (
                              <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted bg-wash px-2.5 py-1.5 rounded-md border border-rule">
                                <MapPin className="w-3.5 h-3.5 text-accent" />
                                <span>{section.address}</span>
                              </div>
                            )}
                            {section.link && (
                              <a
                                href={section.link.url}
                                aria-label={section.link.text + ' · ' + section.heading}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-sm text-accent underline underline-offset-4 py-1.5"
                              >
                                <span>{section.link.text}</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}

                        {section.bullets && section.bullets.length > 0 && (
                          <ul className="space-y-2.5 mt-4 ">
                            {section.bullets.map((bullet, bIdx) => (
                              <li key={bIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-muted">
                                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0"></span>
                                <span className="leading-relaxed">{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {section.listItems && section.listItems.length > 0 && (
                          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {section.listItems.map((item, iIdx) => (
                              <div key={iIdx} className=" flex flex-col justify-between group">
                                <div>
                                  <h3 className="font-bold text-sm text-ink mb-1">{item.title}</h3>
                                  <p className="text-xs text-muted leading-relaxed mb-4">{item.description}</p>
                                </div>
                                {item.link && (
                                  <a
                                    href={item.link.url}
                                    aria-label={item.link.text + ' · ' + item.title}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4 py-2 mt-auto"
                                  >
                                    <span>{item.link.text}</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="border-t border-rule pt-3 mt-4 text-[9px] text-muted text-center leading-relaxed font-mono uppercase tracking-wider shrink-0">
            {t('app_copyright')}
          </div>
        </div>

        </div>
      </motion.div>
    </Modal>
  );
}
