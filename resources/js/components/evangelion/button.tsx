import { Button as ButtonPrimitive } from '@base-ui/react/button';
import type { CSSProperties } from 'react';
import { playSfx } from '@/components/evangelion/sfx';
import { cn } from '@/lib/utils';
import './styles';

export type EvaButtonVariant = 'default' | 'primary' | 'nominal' | 'emergency' | 'monolith';
export type EvaButtonSize = 'default' | 'sm' | 'lg' | 'icon';

type SfxKind = 'click' | 'select' | 'confirm' | 'alert' | 'cut';

const SIZE_STYLES: Record<EvaButtonSize, CSSProperties> = {
    default: {},
    sm: { padding: '5px 10px', fontSize: '11px' },
    lg: { padding: '10px 18px', fontSize: '14px' },
    icon: { padding: 0, width: '28px', height: '28px' },
};

export interface EvaButtonProps extends ButtonPrimitive.Props {
    variant?: EvaButtonVariant;
    size?: EvaButtonSize;
    sfx?: SfxKind | false;
}

export function EvaButton({ variant = 'default', size = 'default', sfx = 'click', className, style, onClick, type = 'button', nativeButton, render, ...props }: EvaButtonProps) {
    return (
        <ButtonPrimitive
            render={render}
            nativeButton={nativeButton ?? (render ? false : true)}
            type={render ? undefined : type}
            data-variant={variant === 'default' ? undefined : variant}
            className={cn('eu-btn', className)}
            style={{ ...SIZE_STYLES[size], ...(typeof style === 'object' ? style : {}) }}
            onClick={(event) => {
                if (sfx !== false) {
                    playSfx(sfx);
                }

                onClick?.(event);
            }}
            {...props}
        />
    );
}
