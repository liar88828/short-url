import { useCopy, type UseCopyOptions } from '@/hooks/use-copy';
import { Button, type ButtonProps } from '@/components/ui/button';
import { CheckIcon, CopyIcon } from 'lucide-react';

export interface CopyButtonProps extends Omit<ButtonProps, 'onClick'> {
    text: string;
    label?: string;
    copiedLabel?: string;
    copyOptions?: UseCopyOptions;
}

export function CopyButton({
    text,
    label = 'Salin',
    copiedLabel = 'Tersalin!',
    copyOptions,
    className = 'h-7 px-2 text-xs',
    variant = 'outline',
    size = 'sm',
    ...props
}: CopyButtonProps) {
    const { copy, copied } = useCopy(copyOptions);

    return (
        <Button
            type="button"
            variant={variant}
            size={size}
            onClick={() => copy(text)}
            className={className}
            title={label}
            {...props}
        >
            {copied ? (
                <>
                    <CheckIcon className="mr-1 h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {copiedLabel}
                </>
            ) : (
                <>
                    <CopyIcon className="mr-1 h-3 w-3" />
                    {label}
                </>
            )}
        </Button>
    );
}

export default CopyButton;
