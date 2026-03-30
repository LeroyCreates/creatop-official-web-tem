import { useState, useRef, useCallback } from 'react';
import { Download, Play, Image as ImageIcon, Loader2 } from 'lucide-react';
import { encodeGif, type GifFrame } from '@/utils/gifEncoder';

interface ExtractedFrame {
  dataUrl: string;
  imageData: ImageData;
  timestamp: number;
}

const VideoToGif = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [frames, setFrames] = useState<ExtractedFrame[]>([]);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(5);
  const [frameRate, setFrameRate] = useState(10);
  const [width, setWidth] = useState(480);
  const [duration, setDuration] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifPreviewUrl, setGifPreviewUrl] = useState('');
  const [progress, setProgress] = useState('');