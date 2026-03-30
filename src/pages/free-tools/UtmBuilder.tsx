import { useState, useEffect, useCallback, useRef } from 'react';
import { Copy, RotateCcw, History, Check, X, QrCode, ExternalLink, ChevronDown, Download, Trash2 } from 'lucide-react';

interface HistoryEntry {
  url: string;
  timestamp: number;
  id: string;
}

interface BulkEntry {
  campaign: string;
  source: string;
  medium: string;
  content?: string;
}

interface ParameterGuideItem {
  key: string;
  name: string;
  description: string;
  examples: string[];
}

// Simple QR Code generator using canvas
const generateQRCode = (text: string, size: number = 200): string => {
  try {
    // Fallback to placeholder QR - in production use qrcode.js or similar library
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Draw simple QR-like pattern based on text hash
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000000';

    // Position markers (3x3 squares)
    const drawMarker = (x: number, y: number) => {
      ctx.fillRect(x, y, 7, 7);
      ctx.clearRect(x + 2, y + 2, 3, 3);
    };
    drawMarker(0, 0);
    drawMarker(size - 21, 0);
    drawMarker(0, size - 21);

    // Simple hash-based pattern
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }

    const random = Math.abs(hash) % 256;
    for (let i = 0; i < size; i += 8) {
      for (let j = 0; j < size; j += 8) {
        if ((Math.random() * 256) < random && i > 21 && j > 21 && i < size - 21 && j < size - 21) {
          ctx.fillRect(i, j, 8, 8);
        }
      }
    }

    return canvas.toDataURL();
  } catch {
    return '';
  }
};

const UtmBuilder = () => {
  const [baseUrl, setBaseUrl] = useState('');
  const [source, setSource] = useState('');
  const [medium, setMedium] = useState('');
  const [campaign, setCampaign] = useState('');
  const [content, setContent] = useState('');
  const [term, setTerm] = useState('');
  const [finalUrl, setFinalUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [urlValidationError, setUrlValidationError] = useState('');
  const [expandedGuide, setExpandedGuide] = useState<string | null>(null);
  const [showBulkMode, setShowBulkMode] = useState(false);
  const [bulkEntries, setBulkEntries] = useState<BulkEntry[]>([
    { campaign: '', source: '', medium: '' }
  ]);
  const [qrCode, setQrCode] = useState('');
  const [showQR, setShowQR] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const parameterGuide: ParameterGuideItem[] = [
    {
      key: 'source',
      name: 'Campaign Source',
      description: 'The referrer of the traffic (e.g., search engine, website, social platform)',
      examples: ['google', 'facebook', 'tiktok', 'instagram', 'newsletter']
    },
    {
      key: 'medium',
      name: 'Campaign Medium',
      description: 'The marketing medium used (e.g., organic search, paid search, email, social)',
      examples: ['cpc', 'organic', 'email', 'social', 'referral', 'display']
    },
    {
      key: 'campaign',
      name: 'Campaign Name',
      description: 'The specific name of the campaign (required for tracking)',
      examples: ['spring_sale', 'product_launch', 'q1_2024', 'seasonal_promo']
    },
    {
      key: 'content',
      name: 'Campaign Content',
      description: 'Used to track different versions/variants of the same ad or call-to-action',
      examples: ['banner_v1', 'video_ad', 'button_blue', 'copy_variant_a']
    },
    {
      key: 'term',
      name: 'Campaign Term',
      description: 'Identifies the paid search keywords or identifiers being used',
      examples: ['ai_tools', 'tiktok_growth', 'video_editing', 'creator_platform']
    }
  ];