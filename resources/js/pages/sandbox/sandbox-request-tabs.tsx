import { useSandboxStore } from '@/stores/use-sandbox-store';
import { SandboxAuthHeaders } from '@/pages/sandbox/sandbox-auth-headers';
import { SandboxCurlPreview } from '@/pages/sandbox/sandbox-curl-preview';
import { SandboxRequestBody } from '@/pages/sandbox/sandbox-request-body';

export type SandboxTabType = 'headers' | 'body' | 'curl';

export interface SandboxItemShortToken {
    short_token?: string;
}

export function SandboxRequestTabs() {
    const sandboxStore = useSandboxStore();

    const activeTab = sandboxStore.activeTab;
    const setActiveTab = sandboxStore.setActiveTab;
    const method = sandboxStore.method;
    const token = sandboxStore.token;
    const setToken = sandboxStore.setToken;
    const selectedItem = sandboxStore.getSelectedItem();
    const requestBody = sandboxStore.requestBody;
    const setRequestBody = sandboxStore.setRequestBody;
    const curlCommand = sandboxStore.getCurlCommand();

    const isBodySupported = ['POST', 'PUT', 'PATCH'].includes(method.toUpperCase());

    return (
        <div className="flex flex-col">
            {/* Tabs Navigation */}
            <div className="flex border-b mt-6 gap-6 text-sm">
                <button
                    type="button"
                    onClick={() => setActiveTab('headers')}
                    className={`pb-2.5 font-medium border-b-2 transition-colors ${
                        activeTab === 'headers'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    Headers &amp; Auth
                </button>
                {isBodySupported && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('body')}
                        className={`pb-2.5 font-medium border-b-2 transition-colors ${
                            activeTab === 'body'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        Request Body (JSON)
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => setActiveTab('curl')}
                    className={`pb-2.5 font-medium border-b-2 transition-colors ${
                        activeTab === 'curl'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    cURL Preview
                </button>
            </div>

            {/* Tab Content */}
            <div className="pt-4">
                {activeTab === 'headers' && (
                    <SandboxAuthHeaders
                        token={token}
                        setToken={setToken}
                        selectedItem={selectedItem}
                    />
                )}

                {activeTab === 'body' && (
                    <SandboxRequestBody
                        requestBody={requestBody}
                        setRequestBody={setRequestBody}
                    />
                )}

                {activeTab === 'curl' && (
                    <SandboxCurlPreview curlCommand={curlCommand} />
                )}
            </div>
        </div>
    );
}
