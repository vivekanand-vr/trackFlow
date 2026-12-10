import ChipsInput from './design/ChipsInput';

const MAX_SKILLS = 3;

function SkillsInput({ skills, onSkillsChange }) {
  return (
    <ChipsInput
      values={skills}
      onChange={onSkillsChange}
      max={MAX_SKILLS}
      placeholder="Type a skill and press Enter"
      fullPlaceholder="Maximum of three skills"
      ariaLabel="Key skills"
    />
  );
}

export default SkillsInput;
