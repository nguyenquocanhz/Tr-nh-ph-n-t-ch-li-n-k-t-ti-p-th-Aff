import React from 'react';

// Fix: Implemented a reusable loader component.
const Loader = ({ message }: { message: string }) => {
  return (
    <div className="flex flex-col items-center justify-center my-8">
      <div 
        className="w-16 h-16 border-4 border-blue-400 border-solid rounded-full animate-spin"
        style={{ borderTopColor: 'transparent' }}
      ></div>
      <p className="mt-4 text-lg text-gray-300">{message}</p>
      <p className="text-sm text-gray-500">Vui lòng đợi trong giây lát...</p>
    </div>
  );
};

export default Loader;