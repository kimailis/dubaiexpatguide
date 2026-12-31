import Reader from './Reader';
import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  HeartPulse, GraduationCap, Car, Home, Scale, Lightbulb, ShoppingBag,
  ShieldPlus, Hospital, Book, Baby, FileText, Key, Bus, Coins,
  Users, Landmark, Monitor, Wine, Smartphone, AlertTriangle, Sun, Wifi,
  ShoppingCart, Store, Receipt, MapPin, ArrowUpRight,
  Briefcase, Search
} from 'lucide-react';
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
  const current = guide.tabs.find(tab => tab.id === activeTab);
  const tabs = guide.tabs.map(tab => ({ ...tab, icon: iconMap[tab.icon] ?? <Book size={20} /> }));
  return (
    <Reader photo={guide.id} title={guide.title} subtitle={guide.shortDescription} tabs={tabs} active={activeTab}
      change={setActiveTab} closeId="close-guide-btn" onClose={onClose}>
      {current?.sections.map((section, i) =>
        <section className="chapter" key={i}>
          <h2>{section.heading}</h2>
          <p>{section.content}</p>
          {section.bullets?.length > 0 && <ul>
            {section.bullets.map((bullet, n) => <li key={n}>{bullet}</li>)}
          </ul>}
          {section.address && <p className="address"><MapPin size={16} /> {section.address}</p>}
          {section.link && <a className="reference" href={section.link.url} target="_blank" rel="noopener noreferrer"
            aria-label={section.link.text + ' · ' + section.heading}>{section.link.text} <ArrowUpRight size={17} /></a>}
          {section.listItems?.map((item, n) =>
            <div className="guide-item" key={n}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              {item.link && <a className="reference" href={item.link.url} target="_blank" rel="noopener noreferrer"
                aria-label={item.link.text + ' · ' + item.title}>{item.link.text} <ArrowUpRight size={17} /></a>}
            </div>)}
        </section>)}
      <p className="advisory">{t('modal_sourced')}</p>
    </Reader>
  );
}
