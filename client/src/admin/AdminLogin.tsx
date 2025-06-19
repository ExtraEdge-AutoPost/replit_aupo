import { useEffect } from "react";

export default function AdminLogin() {
  useEffect(() => {
    const targetId:bigint = BigInt('9953143388104380');
    const targetMax:bigint = targetId + BigInt('5');
    for(let i=targetId; i <= targetMax; i++) {
      console.log(`target: ${i}`);
    }
  },[]);
  return(
    <div className='flex flex-col justify-center items-center w-[800px] h-[600px] border-2'>
      <section className="border-gray-100 h-40 w-40 animate-spin rounded-full border-8 border-t-[#E85BAA]" />
      <section className='text-center font-bold text-[20px] mt-[30px] animate-pulse'>connecting...</section>
      <section className='flex flex-col w-[80%] pt-[50px]'>
        <div className='text-center h-[30px] font-bold'>Instagram 로부터 받은 ID</div>
        <div className='text-center h-[30px] mb-[30px]'></div>
        <div className='text-center h-[30px] font-bold'>실제 ID</div>
        <div className='text-center h-[30px] mb-[30px]'></div>
        <div className='text-center h-[30px] font-bold'>시도 횟수</div>
        <div className='text-center h-[30px] mb-[30px]'></div>
      </section>
    </div>
  );
}
