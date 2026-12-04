import { LuFolderSearch } from "react-icons/lu";
import Button from './design/Button';

const EmptyState = ({ message, actionLabel, onAction }) => (
  <div className='flex flex-col items-center justify-center min-h-[400px] md:min-h-[600px] gap-6 bg-white/95 p-10 rounded-md shadow-md'>
    <div className='flex flex-col items-center gap-4'>
      <LuFolderSearch size={40} className='text-black'/>
      <h2 className='text-center text-xl md:text-2xl font-poppins'>{message}</h2>
    </div>
    {actionLabel && <Button onClick={onAction}>{actionLabel}</Button>}
  </div>
);

export default EmptyState;
