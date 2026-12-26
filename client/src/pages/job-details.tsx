import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation, Link, useSearch } from "wouter";
import { ArrowLeft, Calendar, MapPin, Building2, ExternalLink, Clock, Users, ChevronDown, ChevronUp, Briefcase, FileText, Share2, Printer } from "lucide-react";
import { FaFacebook, FaWhatsapp, FaTwitter, FaLinkedin } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import Breadcrumb, { generateJobBreadcrumbs } from "@/components/Breadcrumb";
import SahanAd from "@/components/SahanAd";
import SahanStickyAd from "@/components/SahanStickyAd";
import { type Job } from "@shared/schema";
import { generateJobOGTitle, generateJobOGDescription } from "@/utils/generateJobOGImage";
import { generateJobSlug } from "@shared/utils";
import { countryLandingPath } from "@shared/jobLanding";
import { sanitizeRichHtml } from "@/lib/sanitizeHtml";

const isExpiredJob = (job: Job) => {
  if (!job.deadline) return false;
  return new Date(job.deadline).getTime() < Date.now();
};

const isPubliclyIndexableJob = (job: Job) => {
  return job.status === "published"
    && job.type === "job"
    && job.visibility !== "private"
    && !isExpiredJob(job);
};

export default function JobDetails() {
  const [match, params] = useRoute("/jobs/:id");
  const [, setLocation] = useLocation();
  const [showFullDescription, setShowFullDescription] = useState(false);
  const jobId = params?.id;
  const searchString = useSearch();
  const token = new URLSearchParams(searchString).get("token") || undefined;
  const apiUrl = token ? `/api/jobs/${jobId}?token=${encodeURIComponent(token)}` : `/api/jobs/${jobId}`;

  // Scroll to top when component mounts or job ID changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [jobId]);

  const { data: job, isLoading, error } = useQuery<Job>({
    queryKey: ['/api/jobs', jobId, token],
    queryFn: () => fetch(apiUrl).then(r => { if (!r.ok) throw new Error('Job not found'); return r.json(); }),
    enabled: !!jobId,
  });

  // Query for related jobs
  const { data: relatedJobs, isLoading: isLoadingRelated } = useQuery<Job[]>({
    queryKey: [`/api/jobs/${jobId}/related`],
    enabled: !!jobId && !!job,
  });

  // Add structured data to head - always run this effect
  useEffect(() => {
    // Remove existing job structured data
    const existingScript = document.querySelector('script[data-job-posting-detail]');
    if (existingScript) {
      existingScript.remove();
    }

    // Add new structured data only for active public jobs eligible for Google Jobs
    if (job && isPubliclyIndexableJob(job)) {
      // Build Google Jobs 2025 compliant structured data
      const cleanDescription = job.description 
        ? job.description.replace(/<[^>]*>/g, '').substring(0, 5000)
        : `Join ${job.organization || 'our humanitarian organization'} in their mission to provide humanitarian aid in ${job.location || 'the field'}, ${job.country || 'East Africa'}. This position offers the opportunity to make a meaningful impact in humanitarian work.`;

      const jobStructuredData: any = {
        "@context": "https://schema.org/",
        "@type": "JobPosting",
        // Required fields with proper Google Jobs formatting
        "title": job.title.substring(0, 100), // Google limit
        "description": cleanDescription,
        "datePosted": new Date(job.datePosted).toISOString().split('T')[0], // YYYY-MM-DD format
        "hiringOrganization": {
          "@type": "Organization",
          "name": job.organization || "Humanitarian Organization"
        },
        "jobLocation": {
          "@type": "Place",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": job.location || "Field Location",
            "addressCountry": job.country === "Kenya" ? "KE" : job.country === "Somalia" ? "SO" : job.country
          }
        }
      };

      // Add optional fields only if they have valid values
      if (job.deadline) {
        const deadlineDate = new Date(job.deadline);
        if (deadlineDate > new Date()) {
          jobStructuredData.validThrough = deadlineDate.toISOString().split('T')[0];
        }
      }

      // Employment type mapping
      const title = job.title.toLowerCase();
      if (title.includes('consultant') || title.includes('contract')) {
        jobStructuredData.employmentType = "CONTRACTOR";
      } else if (title.includes('part-time')) {
        jobStructuredData.employmentType = "PART_TIME";
      } else if (title.includes('intern')) {
        jobStructuredData.employmentType = "INTERN";
      } else {
        jobStructuredData.employmentType = "FULL_TIME";
      }

      // Job location type is valid only for true remote jobs.
      if (job.location && job.location.toLowerCase().includes('remote')) {
        jobStructuredData.jobLocationType = "TELECOMMUTE";
      }

      // Industry classification
      if (job.sector) {
        jobStructuredData.industry = job.sector;
        jobStructuredData.occupationalCategory = job.sector;
      }

      // Qualifications and experience
      if (job.qualifications && job.qualifications.trim()) {
        jobStructuredData.qualifications = job.qualifications.substring(0, 1000);
      }

      if (job.experience && job.experience.trim()) {
        jobStructuredData.experienceRequirements = {
          "@type": "OccupationalExperienceRequirements",
          "monthsOfExperience": job.experience.includes('0-2') ? "0" : 
                               job.experience.includes('3-5') ? "36" :
                               job.experience.includes('5+') ? "60" : "12"
        };
      }

      // Canonical URL
      jobStructuredData.url = `https://somkenjobs.com/jobs/${generateJobSlug(job.title, job.id)}`;

      // Application instructions
      if (job.url) {
        jobStructuredData.applicationContact = {
          "@type": "ContactPoint",
          "contactType": "HR",
          "url": job.url
        };
      }

      // External identifier
      if (job.externalId && job.source) {
        jobStructuredData.identifier = {
          "@type": "PropertyValue",
          "name": job.source,
          "value": job.externalId.toString()
        };
      }

      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-job-posting-detail', 'true');
      script.textContent = JSON.stringify(jobStructuredData, null, 0);
      document.head.appendChild(script);
    }

    // Cleanup function
    return () => {
      const script = document.querySelector('script[data-job-posting-detail]');
      if (script) {
        script.remove();
      }
    };
  }, [job]);

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDeadline = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((dDay.getTime() - nowDay.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "Expired";
    if (diffDays === 0) return "Closes today";
    if (diffDays === 1) return "1 day left";
    return `${diffDays} days left`;
  };

  // Comprehensive function to clean HTML content from Microsoft Office and other sources
  const cleanHtmlContent = (html: string): string => {
    // First, strip HTML tags and get plain text, preserving basic structure
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    // Convert HTML to plain text while preserving some structure
    let text = tempDiv.innerText || tempDiv.textContent || '';
    
    // Clean up the resulting text
    return text
      // Remove Microsoft Office artifacts
      .replace(/0C00">[^<]*<\/[^>]*>/gi, '')
      .replace(/line-height:\d+%;/gi, '')
      .replace(/mso-list:l\d+\s+level\d+\s+lfo\d+>/gi, '')
      .replace(/mso-fareast-font-family:[^;]+;/gi, '')
      .replace(/color:#[0-9A-Fa-f]{6}>/gi, '')
      .replace(/text-indent:-?\d+\.\d+pt;/gi, '')
      .replace(/mso-list:l\d+/gi, '')
      .replace(/tab-stops:list\s+[\d\.]+pt>/gi, '')
      .replace(/mso-bidi-font-family:[^;]+;/gi, '')
      .replace(/mso-themecolor:[^;]+;/gi, '')
      .replace(/text\d+">/gi, '')
      .replace(/level\d+\s+lfo\d+>/gi, '')
      // Clean up multiple spaces and line breaks
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
  };

  const cleanText = (text: string) => {
    if (!text) return '';
    
    let cleanedText = text;
    
    // Only strip Microsoft Office artifacts, preserve intentional HTML formatting
    if (text.includes('<') && text.includes('>')) {
      // Remove Microsoft Office specific tags while preserving basic formatting
      cleanedText = text
        .replace(/<h1[^>]*>/gi, '')
        .replace(/<\/h1>/gi, '')
        .replace(/<div[^>]*>/gi, '')
        .replace(/<\/div>/gi, '')
        .replace(/<span[^>]*>/gi, '')
        .replace(/<\/span>/gi, '')
        .replace(/style="[^"]*"/gi, '')
        .replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ');
    }
    
    // Clean Microsoft Office CSS artifacts that appear as text fragments
    cleanedText = cleanedText
      // Remove percentage-based formatting artifacts 
      .replace(/\d+%;[^">]*"?>/gi, '')
      .replace(/level\d+\s+lfo\d+"?>/gi, '')
      .replace(/list:l\d+\s+level\d+\s+lfo\d+"?>/gi, '')
      .replace(/color:#[0-9A-Fa-f]{6}"?>/gi, '')
      .replace(/line-height:\d+%[;"]*font-family:"?[^"]*"?[;"]*mso-fareast-font-family:[^;"]*[;"]*color:#[0-9A-Fa-f]{6}"?>/gi, '')
      .replace(/font-family:"?[^"]*"?[;"]*mso-fareast-font-family:[^;"]*[;"]*color:#[0-9A-Fa-f]{6}"?>/gi, '')
      .replace(/mso-fareast-font-family:"?[^"]*"?[;"]*color:#[0-9A-Fa-f]{6}"?>/gi, '')
      .replace(/font-family:"?[^"]*"?[;"]*color:#[0-9A-Fa-f]{6}"?>/gi, '')
      .replace(/color:[^;]*[;"]*mso-themecolor:[^;"]*[;"]*>/gi, '')
      .replace(/text\d+"?>/gi, '')
      .replace(/[A-Z0-9]{4}"?>/gi, '')
      .replace(/margin-left:\d+\.\d+pt[;"]*text-align:justify[;"]*>/gi, '')
      .replace(/color:black[;"]*color:black[;"]*>/gi, '')
      .replace(/color:black[;"]*>/gi, '')
      .replace(/text-align:justify[;"]*>/gi, '')
      .replace(/margin-left:\d+\.\d+pt[;"]*>/gi, '')
      .replace(/line-height:\d+%[;"]*>/gi, '')
      .replace(/font-size:\d+\.\d+pt[;"]*>/gi, '')
      .replace(/mso-list:l\d+\s+level\d+\s+lfo\d+[;"]*>/gi, '')
      .replace(/mso-[^;"\s]*[;"]*>/gi, '')
      // Remove standalone CSS fragments
      .replace(/^\s*[";]+\s*>/gm, '')
      .replace(/[";]+\s*>\s*$/gm, '')
      .replace(/>"?\s*$/gm, '')
      .replace(/^[";]*>\s*/gm, '')
      // Clean up escaped characters
      .replace(/\\-/g, '-')           // Fix escaped hyphens
      .replace(/\\\\/g, '')           // Remove double backslashes
      .replace(/\\'/g, "'")           // Fix escaped apostrophes
      .replace(/\\"/g, '"')           // Fix escaped quotes
      .replace(/\\n/g, '\n')          // Fix escaped newlines
      .replace(/\\t/g, ' ')           // Replace escaped tabs with spaces
      .replace(/\\_/g, '_')           // Fix escaped underscores
      .replace(/\\@/g, '@')           // Fix escaped @ symbols
      .replace(/\\\//g, '/')          // Fix escaped forward slashes
      .replace(/\\&/g, '&')           // Fix escaped ampersands
      .replace(/\\:/g, ':')           // Fix escaped colons
      .replace(/\\;/g, ';')           // Fix escaped semicolons
      .replace(/\\,/g, ',')           // Fix escaped commas
      .replace(/\\\./g, '.')          // Fix escaped periods
      .replace(/\\\?/g, '?')          // Fix escaped question marks
      .replace(/\\!/g, '!')           // Fix escaped exclamation marks
      .replace(/\\\(/g, '(')          // Fix escaped opening parentheses
      .replace(/\\\)/g, ')')          // Fix escaped closing parentheses
      .replace(/\\\[/g, '[')          // Fix escaped opening brackets
      .replace(/\\\]/g, ']')          // Fix escaped closing brackets
      .replace(/\\\{/g, '{')          // Fix escaped opening braces
      .replace(/\\\}/g, '}')          // Fix escaped closing braces
      .replace(/\\%/g, '%')           // Fix escaped percent signs
      .replace(/\\\$/g, '$')          // Fix escaped dollar signs
      .replace(/\\#/g, '#')           // Fix escaped hash symbols
      .replace(/\^\^/g, '^')          // Fix escaped caret symbols
      .replace(/\\\*/g, '*')          // Fix escaped asterisks (but handle ** bold separately)
      .replace(/\\\+/g, '+')          // Fix escaped plus signs
      .replace(/\\=/g, '=')           // Fix escaped equals signs
      .replace(/\\</g, '<')           // Fix escaped less than
      .replace(/\\>/g, '>')           // Fix escaped greater than
      .replace(/\\\|/g, '|')          // Fix escaped pipes
      .replace(/\\`/g, '`')           // Fix escaped backticks
      .replace(/\\~/g, '~')           // Fix escaped tildes
      // Clean up formatting
      .replace(/\*{4,}/g, '**')       // Replace 4 or more asterisks with just **
      .replace(/\*{3}/g, '**')        // Replace triple asterisks with double
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>') // Convert **text** to bold (non-greedy)
      .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')             // Convert *text* to italic (non-greedy)
      .replace(/\*\*/g, '')           // Remove any remaining double asterisks
      .replace(/\*+/g, '')            // Remove any remaining single or multiple asterisks
      .replace(/^#{1,6}\s*/gm, '')    // Remove markdown headers (# ## ### etc.) at start of lines
      .replace(/^\s*#{1,6}\s*/gm, '') // Remove markdown headers with leading whitespace
      .replace(/^\s*[\)\]\}]+\s*$/gm, '') // Remove lines that contain only closing brackets/parentheses
      .replace(/^\s*[\)\]\}]+(?=\s)/gm, '') // Remove standalone closing brackets/parentheses at start of lines only if followed by space
      .replace(/(?<=\s)[\)\]\}]+\s*$/gm, '') // Remove standalone closing brackets/parentheses at end of lines only if preceded by space
      // Final cleanup of extra whitespace
      .replace(/\s+/g, ' ')
      .trim();                        // Remove leading/trailing whitespace
      
    return cleanedText;
  };

  // Safe HTML renderer for rich content — preserves tables, lists, headings.
  // Used instead of cleanText() for HTML content that comes from the editor.
  const escapeHtml = (value: string): string => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const legacyPlainTextToHtml = (value: string): string => {
    if (!value) return '';

    const headings = [
      'Terms of Reference',
      'Position Details',
      'Organizational Background',
      'Organisation Background',
      'Organization Background',
      'Project Background',
      'Job Description',
      'Key Responsibilities',
      'Duties and Responsibilities',
      'Responsibilities',
      'Required Qualifications and Experience',
      'Qualifications and Experience',
      'Qualifications',
      'Skills and Competencies',
      'Language Requirements',
      'Working Conditions',
      'Performance Management and Evaluation',
      'Application Submission',
      'How to Apply',
      'Introduction & Background',
      'Objectives of the consultancy',
      'Scope of Work and Deliverables',
      'Expected Deliverables',
      'Duration of contract',
      'Service Terms',
      'Duty Station',
      'Validity',
      'Budget',
      'Payment Modalities',
    ];

    let text = value
      .replace(/\s*={3,}\s*([^=\n]+?)\s*={3,}\s*/g, '\n\n$1\n')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    [...headings].sort((a, b) => b.length - a.length).forEach((heading) => {
      const strictPattern = new RegExp(`(^|\\n|\\s\\d{1,2}\\.\\s*)(${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=\\s+(?:[A-Z]|\\d{1,2}\\.))`, 'gi');
      text = text.replace(strictPattern, '$1\n\n$2\n');
    });

    ['Job Title', 'Project', 'Project Location', 'Location', 'Reporting To', 'Supervises', 'Contract Type', 'Duration', 'Start Date', 'Education', 'Experience', 'Email', 'Deadline', 'Closing Date'].sort((a, b) => b.length - a.length).forEach((label) => {
      const pattern = new RegExp(`\\s+(${label}\\s*:)`, 'gi');
      text = text.replace(pattern, (match, labelText, offset, fullText) => {
        if (offset === 0 || fullText[offset - 1] === '\n') return match;
        const before = fullText.slice(Math.max(0, offset - 12), offset);
        if (label.toLowerCase() === 'location' && /Project\s*$/i.test(before)) {
          return match;
        }
        return `\n${labelText}`;
      });
    });

    const htmlParts: string[] = [];
    let listItems: string[] = [];
    let listTag: 'ul' | 'ol' = 'ul';

    const flushList = () => {
      if (listItems.length) {
        htmlParts.push(`<${listTag}>${listItems.join('')}</${listTag}>`);
        listItems = [];
        listTag = 'ul';
      }
    };

    const isHeading = (line: string) => {
      const normalized = line.replace(/^\d{1,2}\.\s*/, '').replace(/[:\-]\s*$/, '').trim();
      return headings.some((heading) => heading.toLowerCase() === normalized.toLowerCase());
    };

    const mergeMarkerLines = (lines: string[]) => {
      const merged: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (['•', '-', '*'].includes(line) && lines[i + 1]) {
          merged.push(`• ${lines[i + 1]}`);
          i++;
        } else if (/^\d{1,2}\.$/.test(line) && lines[i + 1]) {
          merged.push(`${line} ${lines[i + 1]}`);
          i++;
        } else {
          merged.push(line);
        }
      }
      return merged;
    };

    text.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean).forEach((part) => {
      const lines = mergeMarkerLines(part.split('\n').map(line => line.trim()).filter(Boolean));
      if (lines.length === 1 && isHeading(lines[0])) {
        flushList();
        htmlParts.push(`<h3>${escapeHtml(lines[0].replace(/^\d{1,2}\.\s*/, '').trim())}</h3>`);
        return;
      }

      lines.forEach((line) => {
        const bullet = line.match(/^[•\-\*]\s+(.+)$/);
        const numbered = line.match(/^\d{1,2}[\.)]\s+(.+)$/);
        if (bullet) {
          if (listItems.length && listTag !== 'ul') flushList();
          listTag = 'ul';
          listItems.push(`<li>${escapeHtml(bullet[1])}</li>`);
          return;
        }
        if (numbered && !isHeading(line)) {
          if (listItems.length && listTag !== 'ol') flushList();
          listTag = 'ol';
          listItems.push(`<li>${escapeHtml(numbered[1])}</li>`);
          return;
        }

        flushList();
        const label = line.match(/^([A-Za-z][A-Za-z\s/&()-]{1,45}):\s*(.+)$/);
        if (label) {
          htmlParts.push(`<p><strong>${escapeHtml(label[1])}:</strong> ${escapeHtml(label[2])}</p>`);
        } else if (isHeading(line)) {
          htmlParts.push(`<h3>${escapeHtml(line.replace(/^\d{1,2}\.\s*/, '').trim())}</h3>`);
        } else {
          htmlParts.push(`<p>${escapeHtml(line)}</p>`);
        }
      });
    });

    flushList();
    return htmlParts.join('\n');
  };

  const renderHtmlContent = (html: string): string => {
    if (!html) return '';
    const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(html);
    const source = hasHtmlTags ? html : legacyPlainTextToHtml(html);
    const withMarkdownFormatting = source
      // Convert markdown bold/italic that may appear in plain-text fields
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
    return sanitizeRichHtml(withMarkdownFormatting);
  };

  const getSourceLabel = (source: string | null | undefined) => {
    switch ((source || '').toLowerCase()) {
      case 'somalijobs':
        return 'SomaliJobs';
      case 'reliefweb':
        return 'ReliefWeb';
      case 'unjobs':
      case 'untalent':
        return 'UN Jobs';
      default:
        return source || 'Somken Jobs';
    }
  };

  // Helper function to convert URLs and emails to clickable links
  const convertUrlsToLinks = (text: string) => {
    if (!text) return text;
    
    // Don't process text that already contains HTML links
    if (text.includes('<a ') || text.includes('</a>')) {
      return text;
    }
    
    let processedText = text;
    
    // Enhanced email regex to detect email addresses - make sure it's only emails, not the whole text
    const emailRegex = /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})\b/g;
    
    // First, replace email addresses only (not the whole text)
    processedText = processedText.replace(emailRegex, (match, email) => {
      return `<a href="mailto:${email}" style="color: #0077B5; text-decoration: underline; background-color: #f0f8ff; padding: 2px 4px; border-radius: 4px; border: 1px solid #e0e7ff;">${email}</a>`;
    });
    
    // Enhanced URL regex to catch various URL formats, but exclude those in parentheses following text
    const urlRegex = /((?:https?:\/\/|www\.)[^\s\)\<\>\"\']+)/gi;
    
    // Then, replace URLs only (not the whole text)
    processedText = processedText.replace(urlRegex, (match) => {
      // Skip if this URL is already part of an email link
      if (match.includes('mailto:')) {
        return match;
      }
      
      let href = match;
      let displayText = match;
      
      // Add https:// if it's missing
      if (!match.startsWith('http://') && !match.startsWith('https://')) {
        href = `https://${match}`;
      }
      
      // Truncate display text if URL is very long
      if (displayText.length > 50) {
        displayText = displayText.substring(0, 47) + '...';
      }
      
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color: #0077B5; text-decoration: underline;">${displayText}</a>`;
    });
    
    return processedText;
  };

  // Social media sharing functions
  const createShareUrl = (platform: string, jobTitle: string, jobUrl: string) => {
    // Add cache-busting parameter to force fresh previews
    const cacheBuster = `v=${Date.now()}`;
    const jobUrlWithCacheBuster = `${jobUrl}?${cacheBuster}`;
    
    const encodedTitle = encodeURIComponent(`${jobTitle} - Somken Jobs`);
    const encodedUrl = encodeURIComponent(jobUrlWithCacheBuster);
    const shareText = encodeURIComponent(`Check out this job opportunity: ${jobTitle}`);
    
    switch (platform) {
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${shareText}`;
      case 'whatsapp':
        return `https://wa.me/?text=${shareText}%20${encodedUrl}`;
      case 'twitter':
        return `https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
      default:
        return '';
    }
  };

  // Opens the browser print dialog, where users can print or choose
  // "Save as PDF". The document title becomes the suggested PDF file name.
  const handlePrint = () => {
    if (!job) return;
    const originalTitle = document.title;
    const printTitle = `${job.title} - ${job.organization}`
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const restore = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    document.title = printTitle;
    window.print();
    // Some mobile browsers never fire afterprint; restore once the dialog returns.
    setTimeout(restore, 1000);
  };

  const handleShare = (platform: string) => {
    if (!job) return;
    
    const slug = generateJobSlug(job.title, job.id);
    const jobUrl = `${window.location.origin}/jobs/${slug}`;
    const shareUrl = createShareUrl(platform, job.title, jobUrl);
    
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  // Helper function to create Apply Now button for How to Apply section
  const createApplyButton = (text: string) => {
    let url = null;
    let cleanedText = text;
    
    // First, try to extract URL from markdown-style links [text](url)
    const markdownLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const markdownMatches = Array.from(text.matchAll(markdownLinkRegex));
    
    if (markdownMatches.length > 0) {
      for (const match of markdownMatches) {
        const linkText = match[1];
        const linkUrl = match[2];
        
        // Skip void(0) links and extract the actual website from link text
        if (linkUrl.includes('void(0)') && linkText.includes('.')) {
          // Extract domain from link text (e.g., www.drc.ngo)
          const domainMatch = linkText.match(/(?:www\.)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,})/);
          if (domainMatch) {
            url = `https://${domainMatch[0]}`;
            cleanedText = text; // Keep full text instead of replacing with generic message
            break;
          }
        } else if (!linkUrl.includes('void(0)')) {
          // Use valid URL
          url = linkUrl.startsWith('http') ? linkUrl : `https://${linkUrl}`;
          cleanedText = text; // Keep full text instead of replacing with generic message
          break;
        }
      }
    }
    
    // If no markdown URL found, try regular URL extraction (excluding void(0))
    if (!url) {
      const urlRegex = /((?:https?:\/\/|www\.)[^\s\)\[\]]+)/gi;
      const urlMatches = text.match(urlRegex);
      
      if (urlMatches) {
        // Filter out void(0) URLs and URLs that are part of markdown links
        const validUrls = urlMatches.filter(foundUrl => {
          // Skip void(0) URLs
          if (foundUrl.includes('void(0)')) return false;
          
          // Skip URLs that are part of markdown links (already processed above)
          const markdownCheck = new RegExp(`\\[([^\\]]+)\\]\\(${foundUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`);
          if (markdownCheck.test(text)) return false;
          
          return true;
        });
        
        if (validUrls.length > 0) {
          url = validUrls[0];
          // Add https:// if it's missing
          if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = `https://${url}`;
          }
          // Keep the full text instead of removing the URL
          cleanedText = text;
        }
      }
    }
    
    // If we found a valid URL, create the apply button
    if (url) {
      return `
        <div class="flex flex-col gap-4">
          <div class="text-sm text-gray-700 leading-relaxed">
            ${convertUrlsToLinks(cleanedText) || 'Click the button below to apply for this position.'}
          </div>
          <a href="${url}" target="_blank" rel="noopener noreferrer" 
             class="inline-flex items-center justify-center gap-2 px-4 py-2 text-white font-medium rounded-lg transition-colors duration-200 w-auto max-w-fit no-underline"
             style="background-color: #0077B5; border: none; text-decoration: none;"
             onmouseover="this.style.backgroundColor='#005885'"
             onmouseout="this.style.backgroundColor='#0077B5'">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
            </svg>
            Apply Now
          </a>
        </div>
      `;
    }

    const emailMatch = text.match(/\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})\b/i);
    if (emailMatch) {
      const email = emailMatch[1];
      return `
        <div class="apply-action-box">
          <div class="text-sm text-gray-700 leading-relaxed">
            ${convertUrlsToLinks(text)}
          </div>
          <a href="mailto:${email}" class="apply-action-link">
            Email application
          </a>
        </div>
      `;
    }
    
    // If no valid URL found, just return the text with conversion
    return convertUrlsToLinks(text);
  };

  const renderDescription = (job: Job) => {
    if (!job) return null;
    
    // Use the full HTML description if available, otherwise use the regular description
    let fullDescription = job.bodyHtml || job.description;
    // Older jobs baked an "<h3>Attachments</h3><ul>…</ul>" block into the body,
    // duplicating the dedicated Attachments card. Strip that block ONLY when the
    // card will actually render (job.attachmentUrl present) — otherwise the body
    // copy is the only place the attachment appears, so it must stay visible.
    if (job.attachmentUrl && fullDescription) {
      fullDescription = fullDescription.replace(
        /<h3[^>]*>\s*Attachments\s*<\/h3>\s*<ul[\s\S]*?<\/ul>/gi,
        '',
      );
    }
    
    // Count visible (plain text) words only — not HTML tags — to decide if "Show More" is needed
    const plainText = fullDescription.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const wordCount = plainText.split(/\s+/).filter(w => w.length > 0).length;
    const shouldShowMore = wordCount > 250;
    
    // Always display the full HTML — use CSS max-height to hide the overflow, not string slicing
    return (
      <div className="space-y-4">
        <div className="prose prose-gray max-w-none">
          <div 
            className="space-y-4 break-words overflow-wrap-anywhere rich-text-content print-expand"
            dangerouslySetInnerHTML={{
              __html: renderHtmlContent(fullDescription)
            }}
            style={{
              lineHeight: '1.6',
              fontSize: '16px',
              ...(!showFullDescription && shouldShowMore ? {
                maxHeight: '640px',
                overflow: 'hidden',
                maskImage: 'linear-gradient(to bottom, black 80%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 80%, transparent 100%)',
              } : {})
            }}
          />
        </div>
        
        {shouldShowMore && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFullDescription(!showFullDescription)}
            className="mt-4 flex items-center gap-2 print:hidden"
          >
            {showFullDescription ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Show More
              </>
            )}
          </Button>
        )}
      </div>
    );
  };

  const getSectorBadgeColor = (sector: string | null) => {
    if (!sector) return "badge-gray";
    
    switch (sector.toLowerCase()) {
      case "health":
        return "badge-blue";
      case "education":
        return "badge-purple";
      case "wash":
      case "water":
        return "badge-blue";
      case "protection":
        return "badge-pink";
      case "food security":
      case "nutrition":
        return "badge-yellow";
      default:
        return "badge-gray";
    }
  };



  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="main-container max-w-5xl">
          <div className="space-y-6">
            <Skeleton className="h-8 w-32" />
            <div className="lg:flex lg:gap-8">
              <div className="hidden lg:block lg:w-80 lg:flex-shrink-0">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <Skeleton className="h-6 w-20" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-20 w-full" />
                    </CardContent>
                  </Card>
                </div>
              </div>
              <div className="flex-1 lg:max-w-4xl">
                <Card>
                  <CardHeader>
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-6 w-1/2" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-40 w-full" />
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="main-container max-w-5xl">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-foreground mb-4">Job Not Found</h2>
            <p className="text-muted-foreground mb-6">
              {error ? "Error loading job details" : "The job you're looking for doesn't exist or has been removed."}
            </p>
            <Button onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setLocation("/");
            }}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const expiredJob = isExpiredJob(job);
  const indexableJob = isPubliclyIndexableJob(job);
  const privateOrTokenJob = job.visibility === 'private' || !!token;
  const robotsContent = !privateOrTokenJob && !indexableJob ? 'noindex, follow' : undefined;

  const isTender = (job as any).type === 'tender';
  const canonicalJobUrl = `https://somkenjobs.com/jobs/${generateJobSlug(job.title, job.id)}`;
  // Private postings are only reachable through their tokenized link, so print
  // that link; public postings print the clean canonical URL.
  const printUrl = privateOrTokenJob && typeof window !== 'undefined' ? window.location.href : canonicalJobUrl;

  return (
    <div className="min-h-screen bg-background job-print-page">
      {job && (
        <SEOHead 
          title={job.title}
          description={job.description || "Join this humanitarian organization in their mission to make a difference."}
          canonicalUrl={`https://somkenjobs.com/jobs/${generateJobSlug(job.title, job.id)}`}
          jobLocation={job.location}
          jobOrganization={job.organization}
          jobDeadline={job.deadline ? new Date(job.deadline).toISOString() : undefined}
          jobSector={job.sector || undefined}
          jobCountry={job.country}
          jobPostedDate={new Date(job.datePosted).toISOString()}
          pageType="job-detail"
          optimizeTitleAndDescription={true}
          noindex={privateOrTokenJob || !indexableJob}
          robotsContent={robotsContent}
        />
      )}
      <Header />
      
      <main className="main-container max-w-5xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb 
          items={generateJobBreadcrumbs(job.title, job.sector || undefined, true)}
        />
        
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setLocation("/jobs");
          }}
          className="mb-6 print:hidden"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Jobs
        </Button>

        {expiredJob && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            This job is expired, but the archived details remain available for reference.
          </div>
        )}


        {/* Desktop Layout with Sidebar */}
        <div className="lg:flex lg:gap-8">
          {/* Left Sidebar - Hidden on mobile */}
          <div className="hidden lg:block lg:w-80 lg:flex-shrink-0 print:hidden">
            <div className="sticky top-6 space-y-6">
              {/* House advert */}
              <SahanAd slot="mpu" />

              {/* Job Details Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Job Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Organization</label>
                    <div className="flex flex-col gap-1">
                      <p className="text-foreground font-medium">{job.organization}</p>
                      <Link 
                        href={`/jobs?organization=${encodeURIComponent(job.organization)}`}
                        className="text-blue-600 hover:text-blue-800 underline text-xs inline-block"
                        data-testid={`link-organization-${job.organization.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        → View all {job.organization} jobs
                      </Link>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Location</label>
                    <div className="flex flex-col gap-1">
                      <p className="text-foreground">{job.location}, {job.country}</p>
                      <Link
                        href={countryLandingPath(job.country) || "/jobs"}
                        className="text-blue-600 hover:text-blue-800 underline text-xs inline-block"
                        data-testid={`link-country-${job.country.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        → More jobs in {job.country}
                      </Link>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Sector</label>
                    <div className="flex flex-col gap-1">
                      <p className="text-foreground">{job.sector || "General"}</p>
                      {job.sector && (
                        <Link
                          href={`/jobs?sector=${encodeURIComponent(job.sector)}`}
                          className="text-blue-600 hover:text-blue-800 underline text-xs inline-block"
                          data-testid={`link-sector-${job.sector.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          → Browse {job.sector} sector jobs
                        </Link>
                      )}
                    </div>
                  </div>
                  {job.experience && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Experience Level</label>
                      <p className="text-foreground">{job.experience}</p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Source</label>
                    <p className="text-foreground">{getSourceLabel(job.source)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Posted</label>
                    <p className="text-foreground">{formatDate(job.datePosted)}</p>
                  </div>
                  {job.deadline && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Deadline</label>
                      <p className="text-foreground font-medium text-red-600">{formatDeadline(job.deadline)}</p>
                    </div>
                  )}
                </CardContent>
              </Card>


              {/* Related Jobs Card */}
              {relatedJobs && relatedJobs.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Related Jobs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {relatedJobs.slice(0, 5).map((relatedJob) => (
                        <div key={relatedJob.id} className="border-b border-gray-100 pb-3 last:border-b-0">
                          <h4 className="font-medium text-sm mb-2 leading-tight">
                            <Button
                              variant="link"
                              className="p-0 h-auto text-left font-medium text-blue-600 hover:text-blue-800 break-words hyphens-auto flex items-start gap-1"
                              onClick={() => {
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                const slug = generateJobSlug(relatedJob.title, relatedJob.id);
                                setLocation(`/jobs/${slug}`);
                              }}
                              style={{ 
                                wordBreak: 'break-word',
                                overflowWrap: 'break-word',
                                whiteSpace: 'normal',
                                textAlign: 'left',
                                display: 'flex',
                                width: '100%'
                              }}
                            >
                              {(relatedJob as any).type === 'tender' ? (
                                <FileText className="h-3 w-3 mt-0.5 flex-shrink-0 text-orange-600" />
                              ) : (
                                <Briefcase className="h-3 w-3 mt-0.5 flex-shrink-0 text-blue-600" />
                              )}
                              <span className="flex-1">{relatedJob.title}</span>
                            </Button>
                          </h4>
                          <p className="text-xs text-muted-foreground mb-1 break-words">
                            {relatedJob.organization}
                          </p>
                          <p className="text-xs text-muted-foreground break-words">
                            {relatedJob.location}, {relatedJob.country}
                          </p>
                          {relatedJob.deadline && (
                            <p className="text-xs text-red-600 mt-1">
                              {formatDeadline(relatedJob.deadline)}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    {relatedJobs.length > 5 && (
                      <Button
                        variant="link"
                        className="p-0 text-sm text-blue-600 hover:text-blue-800 mt-3"
                        onClick={() => {
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                          setLocation("/");
                        }}
                      >
                        View all jobs →
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}



              
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 lg:max-w-4xl">
            <div className="card-content-responsive">
              {/* Print-only letterhead */}
              <div className="hidden print:flex items-end justify-between border-b-2 border-[#0077B5] pb-2 mb-4">
                <div>
                  <div className="text-xl font-bold text-[#0077B5]">Somken Jobs</div>
                  <div className="text-xs text-gray-600">East Africa's job & tender board · somkenjobs.com</div>
                </div>
                <div className="text-xs text-gray-600 text-right">
                  {isTender ? 'Tender' : 'Job'} details · Printed {formatDate(new Date())}
                </div>
              </div>

              {/* Job Header */}
              <Card className="mb-6">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-2xl md:text-3xl font-bold mb-4 print:text-xl print:mb-2">
                        {job.title}
                      </CardTitle>
                      <div className="flex items-center flex-wrap gap-4 text-muted-foreground mb-4 print:hidden">
                        <span className="flex items-center">
                          <Building2 className="mr-2 h-4 w-4" />
                          {job.organization}
                        </span>
                        <span className="flex items-center">
                          <MapPin className="mr-2 h-4 w-4" />
                          {job.location}, {job.country}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="mr-2 h-4 w-4" />
                          Posted {formatDate(job.datePosted)}
                        </span>
                        {job.deadline && (
                          <span className="flex items-center">
                            <Clock className="mr-2 h-4 w-4" />
                            Deadline: {formatDeadline(job.deadline)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 print:hidden">
                        {job.sector && (
                          <Badge className={`badge ${getSectorBadgeColor(job.sector)}`}>
                            {job.sector}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Print-only key facts (the sidebar with these is hidden when printing) */}
                  <dl className="hidden print:grid grid-cols-2 gap-x-6 gap-y-1 border-t pt-3 text-sm">
                    {job.jobNumber && (
                      <div><dt className="inline font-semibold">Reference: </dt><dd className="inline">{job.jobNumber}</dd></div>
                    )}
                    <div><dt className="inline font-semibold">Type: </dt><dd className="inline">{isTender ? 'Tender' : 'Job'}</dd></div>
                    <div><dt className="inline font-semibold">Organization: </dt><dd className="inline">{job.organization}</dd></div>
                    <div><dt className="inline font-semibold">Location: </dt><dd className="inline">{job.location}, {job.country}</dd></div>
                    {job.sector && (
                      <div><dt className="inline font-semibold">Sector: </dt><dd className="inline">{job.sector}</dd></div>
                    )}
                    <div><dt className="inline font-semibold">Posted: </dt><dd className="inline">{formatDate(job.datePosted)}</dd></div>
                    {job.deadline && (
                      <div><dt className="inline font-semibold">Deadline: </dt><dd className="inline">{formatDate(job.deadline)}</dd></div>
                    )}
                    <div className="col-span-2 break-all"><dt className="inline font-semibold">Link: </dt><dd className="inline">{printUrl}</dd></div>
                  </dl>

                  {/* Social Media Share + Print */}
                  <div className="border-t pt-4 print:hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Share2 className="h-4 w-4" />
                        Share this job:
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleShare('facebook')}
                          className="h-8 w-8 p-0 hover:bg-blue-50 hover:border-blue-300"
                          title="Share on Facebook"
                        >
                          <FaFacebook className="h-4 w-4 text-blue-600" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleShare('whatsapp')}
                          className="h-8 w-8 p-0 hover:bg-green-50 hover:border-green-300"
                          title="Share on WhatsApp"
                        >
                          <FaWhatsapp className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleShare('twitter')}
                          className="h-8 w-8 p-0 hover:bg-blue-50 hover:border-blue-300"
                          title="Share on Twitter"
                        >
                          <FaTwitter className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleShare('linkedin')}
                          className="h-8 w-8 p-0 hover:bg-blue-50 hover:border-blue-300"
                          title="Share on LinkedIn"
                        >
                          <FaLinkedin className="h-4 w-4 text-blue-700" />
                        </Button>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePrint}
                      className="h-8 gap-2"
                      title={`Print or save this ${isTender ? 'tender' : 'job'} as a PDF`}
                      data-testid="button-print-job"
                    >
                      <Printer className="h-4 w-4" />
                      Print / Save as PDF
                    </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* House advert — mobile counterpart of the sidebar unit */}
              <SahanAd slot="mpu" className="mb-6 lg:hidden print:hidden" />

              {/* Job Description */}
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Users className="mr-2 h-5 w-5" />
                    Job Description & Requirements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {renderDescription(job)}
                </CardContent>
              </Card>

              {/* Experience Requirements */}
              {job.experience && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle>Experience Required</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-foreground leading-relaxed">{job.experience}</p>
                  </CardContent>
                </Card>
              )}

              {/* Qualifications */}
              {job.qualifications && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle>Qualifications</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-gray max-w-none">
                      <div
                        className="text-foreground leading-relaxed break-words rich-text-content"
                        dangerouslySetInnerHTML={{
                          __html: renderHtmlContent(job.qualifications)
                        }}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}



              {/* How to Apply */}
              {job.howToApply && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle>How to Apply</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-gray max-w-none">
                      <div
                        className="text-foreground leading-relaxed break-words overflow-wrap-anywhere text-sm md:text-base"
                        style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                        dangerouslySetInnerHTML={{
                          __html: createApplyButton(renderHtmlContent(job.howToApply))
                        }}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Attachment Section — shown below How to Apply */}
              {(() => {
                if (!job.attachmentUrl) return null;
                type AttachItem = string | { url: string; label: string };
                let items: AttachItem[] = [];
                try {
                  items = job.attachmentUrl.startsWith('[')
                    ? JSON.parse(job.attachmentUrl)
                    : [job.attachmentUrl];
                } catch {
                  items = [job.attachmentUrl];
                }
                if (items.length === 0) return null;
                return (
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle>Attachments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {items.map((item, idx) => {
                          const isLink = typeof item !== 'string';
                          const href = isLink ? item.url : item;
                          // Derive a friendly filename from the last URL segment
                          // for uploaded files — works for both /uploads/… paths
                          // and absolute Vercel Blob URLs; falls back to the raw
                          // value for plain links without a filename.
                          const displayName = isLink
                            ? item.label
                            : (() => {
                                const seg = item.split('?')[0].split('/').pop() || '';
                                if (seg && /\.[a-z0-9]{2,6}$/i.test(seg)) {
                                  return decodeURIComponent(seg.replace(/^\d+-/, ''));
                                }
                                return item;
                              })();
                          return (
                            <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="flex-shrink-0 print:hidden">
                                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isLink ? 'bg-emerald-600' : 'bg-[#0077B5]'}`}>
                                  {isLink ? (
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                    </svg>
                                  ) : (
                                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                    </svg>
                                  )}
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                                {isLink && (
                                  <p className="text-xs text-gray-500 truncate print:hidden">{href}</p>
                                )}
                                <p className="hidden print:block text-xs text-gray-600 break-all">
                                  {href.startsWith('http') ? href : `https://somkenjobs.com${href.startsWith('/') ? '' : '/'}${href}`}
                                </p>
                              </div>
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                {...(!isLink ? { download: true } : {})}
                                className="flex-shrink-0 inline-flex items-center px-3 py-1.5 text-sm font-medium text-[#0077B5] border border-[#0077B5] rounded-md print:hidden hover:bg-[#0077B5] hover:text-white transition-colors"
                              >
                                {isLink ? 'Open' : 'Download'}
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}





              {/* Find Similar Jobs - Comprehensive Internal Linking Section */}
              <Card className="mb-6 border-blue-100 bg-blue-50/50 print:hidden">
                <CardHeader>
                  <CardTitle className="flex items-center text-blue-900">
                    <Briefcase className="mr-2 h-5 w-5" />
                    Find Similar Jobs & Opportunities
                  </CardTitle>
                  <p className="text-sm text-blue-700 mt-2">
                    Discover more career opportunities that match your interests and qualifications
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Sector-Based Links */}
                    {job.sector && (
                      <div className="space-y-3">
                        <h4 className="font-semibold text-sm text-blue-900 border-b border-blue-200 pb-1">
                          {job.sector} Sector Jobs
                        </h4>
                        <div className="space-y-2">
                          <Link
                            href={`/jobs?sector=${encodeURIComponent(job.sector)}`}
                            className="text-blue-600 hover:text-blue-800 underline text-sm font-medium inline-block"
                            data-testid={`similar-jobs-sector-${job.sector.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            → Browse all {job.sector} sector jobs in East Africa
                          </Link>
                          <Link
                            href={`/jobs?sector=${encodeURIComponent(job.sector)}&country=${encodeURIComponent(job.country)}`}
                            className="text-blue-600 hover:text-blue-800 underline text-sm inline-block"
                            data-testid={`similar-jobs-sector-country-${job.sector.toLowerCase().replace(/\s+/g, '-')}-${job.country.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            → {job.sector} jobs specifically in {job.country}
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Country & Location-Based Links */}
                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm text-blue-900 border-b border-blue-200 pb-1">
                        {job.country} Opportunities
                      </h4>
                      <div className="space-y-2">
                        <Link
                          href={`/jobs?country=${encodeURIComponent(job.country)}`}
                          className="text-blue-600 hover:text-blue-800 underline text-sm font-medium inline-block"
                          data-testid={`similar-jobs-country-${job.country.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          → All current jobs in {job.country}
                        </Link>
                        <Link
                          href={`/jobs?country=${encodeURIComponent(job.country)}&datePosted=week`}
                          className="text-blue-600 hover:text-blue-800 underline text-sm inline-block"
                          data-testid={`similar-jobs-country-recent-${job.country.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          → Latest jobs posted this week in {job.country}
                        </Link>
                      </div>
                    </div>

                    {/* Organization-Based Links */}
                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm text-blue-900 border-b border-blue-200 pb-1">
                        {job.organization} Careers
                      </h4>
                      <div className="space-y-2">
                        <Link
                          href={`/jobs?organization=${encodeURIComponent(job.organization)}`}
                          className="text-blue-600 hover:text-blue-800 underline text-sm font-medium inline-block"
                          data-testid={`similar-jobs-organization-${job.organization.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          → View all current {job.organization} openings
                        </Link>
                        <Link
                          href="/organizations"
                          className="text-blue-600 hover:text-blue-800 underline text-sm inline-block"
                          data-testid="similar-jobs-organizations-page"
                        >
                          → Explore other leading humanitarian organizations
                        </Link>
                      </div>
                    </div>

                    {/* Experience & Career Level Links */}
                    {job.experience && (
                      <div className="space-y-3">
                        <h4 className="font-semibold text-sm text-blue-900 border-b border-blue-200 pb-1">
                          Career Level Opportunities
                        </h4>
                        <div className="space-y-2">
                          <Link
                            href={`/jobs?search=${encodeURIComponent(job.experience.toLowerCase().includes('senior') ? 'senior' : job.experience.toLowerCase().includes('junior') ? 'junior' : 'manager')}`}
                            className="text-blue-600 hover:text-blue-800 underline text-sm inline-block"
                            data-testid="similar-jobs-experience-level"
                          >
                            → Jobs for {job.experience} professionals
                          </Link>
                          <Link
                            href="/career-resources"
                            className="text-blue-600 hover:text-blue-800 underline text-sm inline-block"
                            data-testid="similar-jobs-career-resources"
                          >
                            → Career advancement resources & tips
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Call-to-Action Section */}
                  <div className="mt-6 pt-4 border-t border-blue-200">
                    <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                      <Link
                        href="/jobs"
                        className="inline-flex items-center justify-center px-4 py-2 border border-blue-300 text-blue-700 hover:bg-blue-100 rounded-md font-medium transition-colors"
                        data-testid="similar-jobs-browse-all"
                      >
                        Browse All Job Opportunities
                      </Link>
                      <Link
                        href="/jobs?datePosted=today"
                        className="inline-flex items-center justify-center px-4 py-2 border border-blue-300 text-blue-700 hover:bg-blue-100 rounded-md font-medium transition-colors"
                        data-testid="similar-jobs-latest"
                      >
                        View Today's Latest Jobs
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Mobile Related Jobs - Show below main content on mobile */}
              <div className="lg:hidden print:hidden">
                {relatedJobs && relatedJobs.length > 0 && (
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle>Related Jobs</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {relatedJobs.slice(0, 3).map((relatedJob) => (
                          <div key={relatedJob.id} className="border-b border-gray-100 pb-3 last:border-b-0">
                            <h4 className="font-medium text-sm mb-2 leading-tight">
                              <Link
                                href={`/jobs/${relatedJob.id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 break-words hyphens-auto flex items-start gap-1 no-underline"
                                style={{ 
                                  wordBreak: 'break-word',
                                  overflowWrap: 'break-word',
                                  whiteSpace: 'normal',
                                  textAlign: 'left',
                                  display: 'flex',
                                  width: '100%'
                                }}
                              >
                                {(relatedJob as any).type === 'tender' ? (
                                  <FileText className="h-3 w-3 mt-0.5 flex-shrink-0 text-orange-600" />
                                ) : (
                                  <Briefcase className="h-3 w-3 mt-0.5 flex-shrink-0 text-blue-600" />
                                )}
                                <span className="flex-1">{relatedJob.title}</span>
                              </Link>
                            </h4>
                            <p className="text-xs text-muted-foreground mb-1 break-words">
                              {relatedJob.organization}
                            </p>
                            <p className="text-xs text-muted-foreground break-words">
                              {relatedJob.location}, {relatedJob.country}
                            </p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
              {/* Print-only footer */}
              <div className="hidden print:block border-t pt-2 mt-4 text-xs text-gray-600">
                Printed from Somken Jobs (somkenjobs.com) on {formatDate(new Date())}. Always confirm details and deadlines with the {isTender ? 'issuing' : 'hiring'} organization.
              </div>
            </div>
          </div>
        </div>
      </main>

      <div className="mx-auto hidden max-w-7xl px-4 pb-10 sm:px-6 md:block lg:px-8 print:hidden">
        <SahanAd slot="footer" />
      </div>

      <Footer />

      <div className="print:hidden">
        <SahanStickyAd />
      </div>
    </div>
  );
}
