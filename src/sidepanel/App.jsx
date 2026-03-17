import React, { useState, useCallback, Suspense } from 'react';
import { LayoutDashboard, Code2, Network } from 'lucide-react';
import Header from './components/ui/Header';
import Footer from './components/ui/Footer';
import TabNav from './components/ui/TabNav';
import Skeleton from './components/ui/Skeleton';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { useMessages } from './hooks/useMessages';
import { useTabInfo } from './hooks/useTabInfo';

const DashboardTab = React.lazy(() => import('./components/tabs/DashboardTab'));
const DOMTab = React.lazy(() => import('./components/tabs/DOMTab'));
const NetworkTab = React.lazy(() => import('./components/tabs/NetworkTab'));

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'dom', label: 'DOM', icon: Code2 },
  { id: 'network', label: 'Network', icon: Network },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [networkRequests, setNetworkRequests] = useState([]);
  const [domData, setDomData] = useState(null);
  const [mutations, setMutations] = useState([]);
  const tabInfo = useTabInfo();

  // Subscribe to background messages
  useMessages({
    NETWORK_REQUEST_UPDATE: (msg) => {
      setNetworkRequests((prev) => [...prev, msg.data]);
    },
    DOM_DATA_UPDATE: (msg) => {
      setDomData(msg.data);
    },
    DOM_MUTATION: (msg) => {
      setMutations((prev) => [...prev.slice(-99), msg.data]);
    },
  });

  // Scan page — injects element-finder into the active tab
  const handleScanPage = useCallback(async () => {
    if (!tabInfo.tabId) return;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tabInfo.tabId },
      func: () => {
        function buildTree(el, depth = 0, maxDepth = 3) {
          if (depth >= maxDepth) return null;

          const children = [];
          for (const child of el.children) {
            const node = buildTree(child, depth + 1, maxDepth);
            if (node) children.push(node);
          }

          return {
            tag: el.tagName.toLowerCase(),
            id: el.id || null,
            classes: [...el.classList],
            children,
            textContent:
              children.length === 0 && el.textContent
                ? el.textContent.trim().slice(0, 100)
                : null,
          };
        }

        return buildTree(document.body);
      },
    });

    const tree = results?.[0]?.result;
    if (tree) {
      setDomData(tree);
      // Also notify background
      chrome.runtime.sendMessage({ type: 'DOM_DATA', data: tree });
    }
  }, [tabInfo.tabId]);

  // Clear network requests
  const handleClearNetwork = useCallback(() => {
    setNetworkRequests([]);
    if (tabInfo.tabId) {
      chrome.runtime.sendMessage({
        type: 'CLEAR_NETWORK_REQUESTS',
        tabId: tabInfo.tabId,
      });
    }
  }, [tabInfo.tabId]);

  return (
    <div className="sidepanel-app">
      <Header />
      <TabNav tabs={TABS} active={activeTab} onChange={setActiveTab} />
      <main>
        <Suspense fallback={<Skeleton variant="card" />}>
          <ErrorBoundary key={activeTab}>
            {activeTab === 'dashboard' && (
              <DashboardTab
                tabInfo={tabInfo}
                networkCount={networkRequests.length}
                domElementCount={domData?.children?.length || 0}
              />
            )}
            {activeTab === 'dom' && (
              <DOMTab
                tabInfo={tabInfo}
                domData={domData}
                mutations={mutations}
                onScanPage={handleScanPage}
              />
            )}
            {activeTab === 'network' && (
              <NetworkTab
                requests={networkRequests}
                onClear={handleClearNetwork}
              />
            )}
          </ErrorBoundary>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
