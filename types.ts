import React from 'react';

export enum Page {
  Home = 'Home',
  VoiceAgents = 'Voice AI',
  WebsiteCreation = 'Web Creation',
  AIAutomation = 'AI Automations',
  HospitalManagement = 'HMS',
  MatlabAcademy = 'Academy',
  About = 'About',
  Pricing = 'Pricing',
  Blog = 'Blog',
  Contact = 'Contact',
  TeamProfile = 'Leadership Profile',
  PrivacyPolicy = 'Privacy Policy',
  TermsOfService = 'Terms of Service',
  DataDeletion = 'Data Deletion',
}

export interface ServiceCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  tag?: string;
}

export interface FocusArea {
  title: string;
  description: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  badge: string;
  headline?: string;
  imageUrl?: string;
  shortBio: string;
  description: string;
  bioParagraphs?: string[];
  expertise: string[];
  focusAreas?: FocusArea[];
  experience: string;
  vision?: string;
  email?: string;
  phone?: string;
  whatsappUrl?: string;
  linkedin?: string;
}

export interface SummitPhoto {
  id: string;
  src: string;
  badge: string;
  title: string;
  caption: string;
}

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  callout?: string;
}

export interface BlogLinkRef {
  label: string;
  href: string;
  external?: boolean;
}

export interface BlogPost {
  slug: string;
  title: string;
  category: 'Cybersecurity' | 'SaaS & App Security' | 'Payment Security' | 'IoT & Healthcare';
  readTime: string;
  publishedAt: string;
  author: string;
  authorRole: string;
  coverImage: string;
  coverAlt: string;
  excerpt: string;
  takeaways: string[];
  sections: BlogSection[];
  checklist: string[];
  internalLinks: BlogLinkRef[];
  externalRefs: BlogLinkRef[];
  relatedSlugs: string[];
}
