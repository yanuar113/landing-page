import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  className = '',
  disabled = false,
  ...props
}) => {
  const [visible, setVisible] = useState(false);
  const showText = visible && !disabled;

  return (
    <div className="relative">
      <input
        {...props}
        type={showText ? 'text' : 'password'}
        disabled={disabled}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={showText ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={showText}
        title={showText ? 'Sembunyikan password' : 'Tampilkan password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#6b7094] hover:text-[#111218] hover:bg-[#EEF0FB] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-[#3B54FF]"
      >
        {showText ? (
          <EyeOff className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Eye className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
