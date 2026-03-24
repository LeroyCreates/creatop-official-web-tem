import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { resourceLibraryService } from '@/services/resourceLibraryService';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Loader2, Search, FileText, Share2, Eye, Heart, MessageCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

export const LibraryPage = () => {
  const { isAuthenticated, showLoginModal, setShowLoginModal } = useAuth();
  const [activeTab, setActiveTab] = useState<'video' | 'script'>('video');
  const [videos, setVideos] = useState<any[]>([]);
  const [scripts, setScripts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchData();
  }, [isAuthenticated, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'video') {
        const v = await resourceLibraryService.getVideos({ current: 1, size: 50 });
        setVideos(v);
      } else {
        const s = await resourceLibraryService.getScripts({ current: 1, size: 50 });
        setScripts(s);
      }
    } catch(err) {
      toast({ title: 'Error fetching library', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col pt-20">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
           <h2 className="text-xl font-bold text-foreground mb-4">You must be signed in</h2>
           <Button onClick={() => setShowLoginModal(true)}>Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        <h1 className="text-3xl font-bold tracking-tight mb-8">Asset Library</h1>
        
        <div className="flex space-x-2 border-b border-border mb-8">
          <button
             onClick={() => setActiveTab('video')}
             className={`pb-3 px-4 font-medium transition-colors border-b-2 ${activeTab === 'video' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
             Analyzed Videos
          </button>
          <button
             onClick={() => setActiveTab('script')}
             className={`pb-3 px-4 font-medium transition-colors border-b-2 ${activeTab === 'script' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
             Generated Scripts
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
        ) : activeTab === 'video' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.length === 0 ? <p className="text-muted-foreground p-8">No analyzed videos found.</p> : videos.map((v, i) => (
              <Card key={i} className="overflow-hidden hover:shadow-lg transition-shadow bg-card">
                 {v.thumbnailUrl && <img src={v.thumbnailUrl} alt="Thumbnail" className="w-full h-48 object-cover border-b" />}
                 <div className="p-4 space-y-3">
                   <div className="flex items-start justify-between gap-2">
                     <h3 className="font-semibold line-clamp-2 text-sm">{v.videoTitle}</h3>
                     <Badge variant="outline">{v.sourcePlatform}</Badge>
                   </div>
                   <p className="text-xs text-muted-foreground line-clamp-2">{v.videoDescription}</p>
                   <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3"/> {v.viewCount || 0}</span>
                      <span className="flex items-center gap-1"><Heart className="w-3 h-3"/> {v.likeCount || 0}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3"/> {v.commentCount || 0}</span>
                   </div>
                   <p className="text-[10px] text-muted-foreground pt-2">Analyzed: {format(new Date(v.uploadDate || Date.now()), 'PP')}</p>
                 </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {scripts.length === 0 ? <p className="text-muted-foreground p-8">No generated scripts found.</p> : scripts.map((s, i) => (
              <Card key={i} className="p-5 hover:shadow-lg transition-shadow bg-card flex flex-col h-full">
                 <div className="flex items-start justify-between mb-3">
                   <div className="flex items-center gap-2">
                     <div className="p-2 bg-primary/10 rounded-lg"><FileText className="w-4 h-4 text-primary" /></div>
                     <h3 className="font-semibold text-sm line-clamp-1">{s.scriptTitle}</h3>
                   </div>
                   <Badge variant="secondary">{s.scriptType}</Badge>
                 </div>
                 <p className="text-xs text-muted-foreground mb-4 line-clamp-3 flex-1">{s.scriptContent}</p>
                 <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t pt-3">
                    <span>{s.wordCount} words</span>
                    <span>{format(new Date(s.updateDate || s.createDate || Date.now()), 'PP')}</span>
                 </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};