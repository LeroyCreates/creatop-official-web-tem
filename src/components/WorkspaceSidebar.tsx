import { Link, useNavigate } from 'react-router-dom';
import {
  Search, FileText, MessageCircle, ShieldAlert,
  BookOpen, Compass, LayoutTemplate, DollarSign,
  Settings, Library, CreditCard,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, ChevronUp } from 'lucide-react';

/* ─── Navigation data ─── */
export type ToolTabKey = 'video-analyzer' | 'script-generator' | 'deep-chat' | 'banned-words';

interface NavItem {
  key: string;
  label: string;
  icon: React.ElementType;
  category: 'tool' | 'resource' | 'system';
  paid?: boolean;
  /** If set, navigates to this path instead of switching workspace tab */
  href?: string;
}

export const TOOL_TABS: NavItem[] = [
  { key: 'video-analyzer', label: 'Analyze', icon: Search, category: 'tool', paid: true },
  { key: 'script-generator', label: 'Script', icon: FileText, category: 'tool', paid: true },
  { key: 'deep-chat', label: 'Chat', icon: MessageCircle, category: 'tool', paid: true },
  { key: 'banned-words', label: 'Check', icon: ShieldAlert, category: 'tool', paid: true },
];

export const RESOURCE_ITEMS: NavItem[] = [
  { key: 'blog', label: 'Blog', icon: BookOpen, category: 'resource', href: '/blog' },
  { key: 'guides', label: 'Guides', icon: Compass, category: 'resource', href: '/guides' },
  { key: 'templates', label: 'Templates', icon: LayoutTemplate, category: 'resource', href: '/templates' },
  { key: 'compare', label: 'Compare', icon: Search, category: 'resource', href: '/compare' },
  { key: 'examples', label: 'Examples', icon: FileText, category: 'resource', href: '/examples' },
];

export const SYSTEM_ITEMS: NavItem[] = [
  { key: 'library', label: 'Library', icon: Library, category: 'system', href: '/library' },
  { key: 'pricing', label: 'Pricing', icon: DollarSign, category: 'system', href: '/pricing' },
  { key: 'settings', label: 'Settings', icon: Settings, category: 'system', href: '/settings' },
];

interface WorkspaceSidebarProps {
  activeTab: string;
  onTabChange: (key: string) => void;
}

export function WorkspaceSidebar({ activeTab, onTabChange }: WorkspaceSidebarProps) {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { user, balance, logout } = useAuth();
  const navigate = useNavigate();

  const renderItem = (item: NavItem) => {
    const isActive = activeTab === item.key;
    const Icon = item.icon;

    const handleClick = () => {
      if (item.href) {
        navigate(item.href);
      } else {
        onTabChange(item.key);
      }
    };

    return (
      <SidebarMenuItem key={item.key}>
        <SidebarMenuButton
          onClick={handleClick}
          className={`transition-colors ${
            isActive
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
          tooltip={collapsed ? item.label : undefined}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{item.label}</span>}
          {!collapsed && item.paid && (
            <Badge variant="outline" className="ml-auto text-[9px] px-1.5 py-0 h-4 border-primary/30 text-primary/70">
              PRO
            </Badge>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarContent>
        {/* Logo */}
        <div className={`flex items-center gap-2 px-4 py-4 ${collapsed ? 'justify-center px-2' : ''}`}>
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
              C
            </div>
            {!collapsed && (
              <span className="text-base font-bold text-foreground tracking-tight">Creatop</span>
            )}
          </Link>
        </div>

        <SidebarSeparator />

        {/* Tools */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
            {!collapsed && 'Tools'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {TOOL_TABS.map(renderItem)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Resources */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
            {!collapsed && 'Resources'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {RESOURCE_ITEMS.map(renderItem)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* System */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {SYSTEM_ITEMS.map(renderItem)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer — User */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="h-auto py-2">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user?.avatar} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {user?.userName?.charAt(0)?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  {!collapsed && (
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{user?.userName || 'User'}</p>
                      {balance !== null && balance !== undefined && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <CreditCard className="h-2.5 w-2.5" />{balance} CR
                        </p>
                      )}
                    </div>
                  )}
                  {!collapsed && <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />}
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-48">
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="h-4 w-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive">
                  <LogOut className="h-4 w-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
