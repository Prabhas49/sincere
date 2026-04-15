'use client';

import React from 'react';

interface WizardStepProps {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    children: React.ReactNode;
    className?: string;
}

export default function WizardStep({ icon, title, subtitle, children, className = '' }: WizardStepProps) {
    return (
        <div className={`wizard-step ${className}`}>
            <div className="step-hero">
                <div className="step-icon-wrapper">{icon}</div>
                <h3>{title}</h3>
                <p>{subtitle}</p>
            </div>
            {children}
        </div>
    );
}
