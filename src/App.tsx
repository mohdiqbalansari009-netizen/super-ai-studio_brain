import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { useTheme } from './hooks/useTheme';
import { useWorkspace, WorkspaceProvider } from './hooks/useWorkspace';
import { OverviewPage } from './pages/OverviewPage';
import { AiBrainPage } from './pages/AiBrainPage';
import { TrendRadarPage } from './pages/TrendRadarPage';
import { VideoFactoryPage } from './pages/VideoFactoryPage';
import { ChannelAnalyticsPage } from './pages/ChannelAnalyticsPage';
import { ShortsStudioPage } from './pages/ShortsStudioPage';
import { LongVideoStudioPage } from './pages/LongVideoStudioPage';
import { SmartEditorPage } from './pages/SmartEditorPage';
import { ThumbnailLabPage } from './pages/ThumbnailLabPage';
import { SeoMasterPage } from './pages/SeoMasterPage';
import { LanguageStudioPage } from './pages/LanguageStudioPage';
import { ContentDnaPage } from './pages/ContentDnaPage';
import { CopyrightRiskPage } from './pages/CopyrightRiskPage';
import { AutopilotPage } from './pages/AutopilotPage';
import { GrowthReportPage } from './pages/GrowthReportPage';
import { ContentCalendarPage } from './pages/ContentCalendarPage';
import { SettingsAccountPage } from './pages/SettingsAccountPage';

const ActiveWorkspaceView: React.FC<{ theme: 'dark' | 'light'; toggleTheme: () => void }> = ({
  theme,
  toggleTheme,
}) => {
  const { activeModule } = useWorkspace();

  switch (activeModule) {
    case 'ai-brain':
      return <AiBrainPage />;
    case 'trend-radar':
      return <TrendRadarPage />;
    case 'video-factory':
      return <VideoFactoryPage />;
    case 'channel-analytics':
      return <ChannelAnalyticsPage />;
    case 'shorts-studio':
      return <ShortsStudioPage />;
    case 'long-studio':
      return <LongVideoStudioPage />;
    case 'smart-editor':
      return <SmartEditorPage />;
    case 'thumbnail-lab':
      return <ThumbnailLabPage />;
    case 'seo-master':
      return <SeoMasterPage />;
    case 'language-studio':
      return <LanguageStudioPage />;
    case 'content-dna':
      return <ContentDnaPage />;
    case 'copyright-risk':
      return <CopyrightRiskPage />;
    case 'autopilot':
      return <AutopilotPage />;
    case 'growth-report':
      return <GrowthReportPage />;
    case 'content-calendar':
      return <ContentCalendarPage />;
    case 'settings':
      return <SettingsAccountPage theme={theme} toggleTheme={toggleTheme} />;
    case 'overview':
    default:
      return <OverviewPage />;
  }
};

export default function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <LayoutShell theme={theme} toggleTheme={toggleTheme}>
          <ActiveWorkspaceView theme={theme} toggleTheme={toggleTheme} />
        </LayoutShell>
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
