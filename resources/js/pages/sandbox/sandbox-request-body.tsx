import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CodeIcon, SparklesIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

export interface SandboxRequestBodyProps {
    requestBody: string;
    setRequestBody: (body: string) => void;
    className?: string;
    disabled?: boolean;
}

export function SandboxRequestBody({
    requestBody,
    setRequestBody,
    className = '',
    disabled = false,
}: SandboxRequestBodyProps) {
    function handleFormatJson() {
        if (!requestBody.trim()) {
            return;
        }

        try {
            const parsed = JSON.parse(requestBody);
            setRequestBody(JSON.stringify(parsed, null, 2));
            toast.success('Format JSON berhasil.');
        } catch {
            toast.error('JSON tidak valid, periksa penulisan sintaks JSON.');
        }
    }

    function handleClear() {
        setRequestBody('{}');
    }

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <div className="flex items-center justify-between">
                <Label htmlFor="req-body" className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <CodeIcon className="h-3.5 w-3.5 text-primary" />
                    Payload JSON (Request Body)
                </Label>
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled || !requestBody.trim()}
                        className="h-6 text-xs px-2 text-muted-foreground hover:text-foreground"
                        onClick={handleClear}
                        title="Reset ke objek kosong"
                    >
                        <Trash2Icon className="mr-1 h-3 w-3" />
                        Kosongkan
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled || !requestBody.trim()}
                        className="h-6 text-xs px-2 bg-background border-border shadow-xs hover:bg-accent"
                        onClick={handleFormatJson}
                    >
                        <SparklesIcon className="mr-1 h-3 w-3 text-primary" />
                        Format JSON
                    </Button>
                </div>
            </div>
            <textarea
                id="req-body"
                rows={8}
                disabled={disabled}
                value={requestBody}
                onChange={(e) => setRequestBody(e.target.value)}
                className="font-mono text-xs bg-muted/40 border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed resize-y min-h-[140px]"
                placeholder="{}"
            />
        </div>
    );
}
