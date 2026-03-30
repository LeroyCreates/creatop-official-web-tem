/**
 * Audio Extractor Service — Web version (ported from Extension)
 * Uses Web Audio API to decode video and generate WAV files
 * Supports URL-based and file-based extraction
 */

export interface AudioExtractionResult {
  success: boolean;
  audioBlob?: Blob;
  fileName?: string;
  error?: string;
}

export class AudioExtractorService {
  private audioContext: AudioContext | null = null;

  /** Extract audio from a video URL */
  async extractAudioFromVideoUrl(videoUrl: string, suggestedFileName?: string): Promise<AudioExtractionResult> {
    try {
      console.log('[AudioExtractor] Fetching video from URL...');
      const response = await fetch(videoUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch video: HTTP ${response.status}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const sizeMB = arrayBuffer.byteLength / 1024 / 1024;
      console.log('[AudioExtractor] Video size:', sizeMB.toFixed(1), 'MB');

      if (sizeMB > 50) {
        throw new Error('Video too large for audio extraction (max 50MB)');
      }

      const audioBlob = await this.extractAudio(arrayBuffer);
      return {
        success: true,
        audioBlob,
        fileName: suggestedFileName || `audio_${Date.now()}.wav`,
      };
    } catch (error) {
      console.error('[AudioExtractor] URL extraction failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Audio extraction failed',
      };
    }
  }

  /** Extract audio from a File object */
  async extractAudioFromFile(file: File): Promise<AudioExtractionResult> {
    try {
      console.log('[AudioExtractor] Processing file:', file.name);
      const arrayBuffer = await file.arrayBuffer();
      const audioBlob = await this.extractAudio(arrayBuffer);
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      return {
        success: true,
        audioBlob,
        fileName: `${baseName}_audio_${Date.now()}.wav`,
      };
    } catch (error) {
      console.error('[AudioExtractor] File extraction failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Audio extraction failed',
      };
    }
  }

  /** Core extraction: decode ArrayBuffer to WAV via Web Audio API */
  private async extractAudio(videoBuffer: ArrayBuffer): Promise<Blob> {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    try {
      const audioBuffer = await this.audioContext.decodeAudioData(videoBuffer.slice(0));
      console.log('[AudioExtractor] Decoded:', {
        duration: audioBuffer.duration.toFixed(1) + 's',
        sampleRate: audioBuffer.sampleRate,
        channels: audioBuffer.numberOfChannels,
      });
      return this.audioBufferToWav(audioBuffer);
    } catch (error) {
      console.warn('[AudioExtractor] Web Audio decode failed, returning raw video as fallback');
      return new Blob([videoBuffer], { type: 'video/mp4' });
    }
  }

  /** Convert AudioBuffer to WAV format Blob */
  private audioBufferToWav(audioBuffer: AudioBuffer): Blob {
    const length = audioBuffer.length;
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const dataSize = length * numChannels * 2;

    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    // WAV header
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);                          // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true); // byte rate
    view.setUint16(32, numChannels * 2, true);              // block align
    view.setUint16(34, 16, true);                           // bits per sample
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    // Interleave channel data
    const channels: Float32Array[] = [];
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(audioBuffer.getChannelData(ch));
    }

    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i]));
        view.setInt16(offset, sample * 0x7FFF, true);
        offset += 2;
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /** Trigger browser download of an audio Blob */
  downloadAudioBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Cleanup AudioContext */
  cleanup(): void {
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

export const audioExtractor = new AudioExtractorService();
