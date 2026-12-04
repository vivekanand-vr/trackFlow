import { useState } from 'react';
import { FiX } from 'react-icons/fi';
import { inputClass } from './design/styles';

const MAX_SKILLS = 3;

function SkillsInput({ skills, onSkillsChange }) {
  const [inputValue, setInputValue] = useState('');
  const isFull = skills.length >= MAX_SKILLS;

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    // Never let Enter submit the surrounding job form.
    e.preventDefault();
    const newSkill = inputValue.trim();
    if (newSkill && !skills.includes(newSkill)) {
      onSkillsChange([...skills, newSkill]);
    }
    setInputValue('');
  };

  return (
    <div className="space-y-2">
      <input
        type="text"
        disabled={isFull}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={isFull ? 'Maximum of three skills' : 'Type a skill and press Enter'}
        enterKeyHint="done"
        className={inputClass}
      />
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span key={skill} className="inline-flex items-center gap-1 rounded-md bg-zinc-100 py-1 pl-2 pr-1 text-xs font-medium text-zinc-700">
              {skill}
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                onClick={() => onSkillsChange(skills.filter(s => s !== skill))}
              >
                <FiX className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default SkillsInput;
