import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useReLoop } from '../../context/ReLoopContext';
import type { ServiceCategory } from '../../types/domain';

interface AiSuggestion {
  suggestedServiceCategory?: ServiceCategory;
  suggestedMaterial?: string;
  suggestedTitle?: string;
  suggestedDescription?: string;
  missingInfoPrompt?: string;
  safetyReminder?: string;
}

interface OptionalAiAssistPanelProps {
  description: string;
  onApplySuggestion: (suggestion: AiSuggestion) => void;
}

export const OptionalAiAssistPanel: React.FC<OptionalAiAssistPanelProps> = ({
  description,
  onApplySuggestion,
}) => {
  const { operationalConfig, firebaseUser } = useReLoop();
  const [consentChecked, setConsentChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiSuggestion | null>(null);

  if (!operationalConfig.geminiConfigured || !firebaseUser) {
    return null;
  }

  const handleAnalyze = async () => {
    if (!consentChecked) return;
    setLoading(true);
    setError(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/ai/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          consentGranted: true,
          description: description.trim() || 'Household recyclable or reusable item',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Optional AI suggestion unavailable.');
      } else {
        setResult(data.suggestion as AiSuggestion);
      }
    } catch {
      setError('Network error reaching optional AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 rounded-xl bg-[#EFECE1] border border-[#242D28]/15 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-[#163D2B]">
        <Sparkles className="w-4 h-4 text-[#287A50]" aria-hidden="true" />
        <span>Optional Item Description Assistant</span>
      </div>

      <label className="flex items-start gap-2 text-xs text-[#55615A] cursor-pointer">
        <input
          type="checkbox"
          checked={consentChecked}
          onChange={(e) => setConsentChecked(e.target.checked)}
          className="mt-0.5 rounded border-[#242D28]/30"
        />
        <span>
          I consent to sending this item description to the server-side Gemini assistant. Suggestions
          never verify battery safety, electrical safety, or monetary value.
        </span>
      </label>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!consentChecked || loading}
          onClick={() => void handleAnalyze()}
          className="px-3.5 py-2 rounded-lg bg-[#163D2B] text-[#F7F6EF] text-xs font-medium disabled:opacity-45 hover:bg-[#287A50]"
        >
          {loading ? 'Generating suggestion...' : 'Suggest Category & Description'}
        </button>
      </div>

      {error && <p className="text-xs text-red-700">{error}</p>}

      {result && (
        <div className="p-3 rounded-lg bg-white border border-[#242D28]/12 space-y-2 text-xs">
          <p className="font-semibold text-[#163D2B]">Suggested: {result.suggestedTitle}</p>
          <p className="text-[#55615A]">{result.suggestedDescription}</p>
          {result.missingInfoPrompt && (
            <p className="text-[#92785C]">Note: {result.missingInfoPrompt}</p>
          )}
          <button
            type="button"
            onClick={() => onApplySuggestion(result)}
            className="px-3 py-1.5 rounded bg-[#287A50] text-white font-medium"
          >
            Apply Suggestion
          </button>
        </div>
      )}
    </div>
  );
};
