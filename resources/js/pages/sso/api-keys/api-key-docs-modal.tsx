import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    baseV1Url: string;
    internalResources: string[];
};

export function ApiKeyDocsModal({ open, onOpenChange, baseV1Url, internalResources }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>API Key Provider Documentation</DialogTitle>
                    <DialogDescription>Authenticate internal API v1 requests or verify external provider keys.</DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 text-sm">
                    <div className="flex flex-col gap-1.5">
                        <span className="font-semibold">1. Internal API Resources ({baseV1Url})</span>
                        <p className="text-xs text-muted-foreground">
                            Pass the API key via <code className="font-mono">X-API-Key</code> or <code className="font-mono">Authorization: Bearer</code> header.
                        </p>
                        <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">{`curl -H "X-API-Key: <YOUR_API_KEY>" "${baseV1Url}/users"`}</pre>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <span className="font-semibold">2. External Provider Key Verification</span>
                        <p className="text-xs text-muted-foreground">
                            External REST provider services can verify incoming API keys, client IPs, rate limits, and route permissions against{' '}
                            <code className="font-mono">POST {baseV1Url}/verify</code>:
                        </p>
                        <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
                            {`POST ${baseV1Url}/verify
Content-Type: application/json
X-API-Key: <YOUR_API_KEY>

{
  "method": "GET",
  "path": "/api/sikube/cpmk/12",
  "ip": "192.168.1.10",
  "provider": "9b2d8912-ee28-4833-a9d7-310bc11f42c7"
}`}
                        </pre>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <span className="font-semibold">Available Internal Resources</span>
                        <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">{internalResources.join('\n')}</pre>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
