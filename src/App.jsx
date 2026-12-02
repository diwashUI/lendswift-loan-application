import LoanApplicationPage from './pages/LoanApplicationPage.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-gray-800">
      <header className="bg-primary-dark text-white">
        <div className="mx-auto flex w-full max-w-[1080px] items-center justify-between px-4 py-4">
          <p className="text-xl font-semibold tracking-tight">LendSwift</p>
          <p className="hidden text-sm text-white/80 sm:block">
            A loan application that respects your time.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 py-8">
        <LoanApplicationPage />
      </main>

      <footer className="border-t border-gray-200 px-4 py-4 text-center text-[13px] text-gray-500">
        LendSwift is a fictional lender built for the Zetheta Full Stack
        Engineer course. No real money moves here.
      </footer>
    </div>
  );
}
