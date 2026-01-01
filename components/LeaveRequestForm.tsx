import React, { useState } from 'react';
import { X, Printer, FileDown, ArrowRight, ZoomIn, ZoomOut } from 'lucide-react';
import { Employee, STATUS_OPTIONS } from '../attendanceData';
import { toArabicNumerals } from '../utils';

interface LeaveRequestFormProps {
  employee: Employee;
  targetDate: Date;
  attendanceData: Record<string, Record<string, string>>;
  holidays: { date: string; name: string }[];
  onClose: () => void;
}

const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({ employee, targetDate, attendanceData, holidays, onClose }) => {
  const [zoomLevel, setZoomLevel] = useState(0.65); // Default zoom level

  // Helper to normalize status for logic checks
  const getNormStatus = (val: string) => {
      if (!val) return 'empty';
      const exact = STATUS_OPTIONS.find(o => o.value === val);
      if (exact) return exact.value;
      if (val.includes('سنوي') || val === 'annual') return 'annual';
      if (val.includes('بدل عيد')) return 'holiday_allowance';
      return val;
  };

  const getDateKey = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
  };

  const formatDate = (date: Date) => {
    return `${date.getDate()} / ${date.getMonth() + 1} / ${date.getFullYear()}`;
  };

  // --- Logic for Annual Leave Streak ---
  const currentKey = getDateKey(targetDate);
  const currentRawStatus = attendanceData[employee.id]?.[currentKey] || '';
  const currentStatus = getNormStatus(currentRawStatus);

  let streakCount = 1;
  let startDate = new Date(targetDate); // Default start is today
  
  // Only calculate streak if current day is Annual
  if (currentStatus === 'annual') {
      const checkDate = new Date(targetDate);
      // Loop backwards up to 30 days to find the start of the streak
      for(let i = 0; i < 30; i++) {
          checkDate.setDate(checkDate.getDate() - 1);
          const key = getDateKey(checkDate);
          const status = getNormStatus(attendanceData[employee.id]?.[key] || '');
          
          if (status === 'annual') {
              streakCount++;
              startDate = new Date(checkDate); // Update start date to this earlier day
          } else {
              break; // Streak broken
          }
      }
  }

  // Calculate Submission Date (Day BEFORE the Start Date of the streak)
  const submissionDate = new Date(startDate);
  submissionDate.setDate(submissionDate.getDate() - 1);

  // Formatted Strings for UI
  const formattedFromDate = formatDate(startDate);
  const formattedToDate = formatDate(targetDate);
  const formattedSubmissionDate = formatDate(submissionDate);

  // --- Dynamic Title and Label Logic ---
  const getLeaveContext = () => {
    let title = 'الاجازة الاعتيادية عن عام 2026';
    let durationLabelAddon = '';

    // 1. Annual Leave Logic
    if (currentStatus === 'annual') {
        // Title stays static as "الاجازة الاعتيادية عن عام 2026"
        durationLabelAddon = `( سنوي ${streakCount} )`;
    }

    // 2. Holiday Allowance Logic
    else if (currentStatus === 'holiday_allowance') {
        // Use the raw text entered by the user if it's descriptive
        let holidayName = '';
        if (currentRawStatus !== 'holiday_allowance' && currentRawStatus !== 'بدل عيد') {
             // If user typed something specific like "بدل عيد 7 يناير", use it
             holidayName = currentRawStatus;
        } else {
             // Fallback to finding name in holidays list
             const holiday = holidays.find(h => h.date === currentKey);
             holidayName = holiday ? `بدل عيد ( ${holiday.name} )` : 'بدل عيد';
        }
        title = `${holidayName} عن عام 2026`;
        durationLabelAddon = `( ${holidayName} )`;
    }

    return { title, durationLabelAddon };
  };

  const { title: titleText, durationLabelAddon } = getLeaveContext();

  const handlePrint = () => {
    window.print();
  };

  // --- Single Form Component to duplicate layout ---
  const SingleForm = ({ showLeftBorder }: { showLeftBorder?: boolean }) => (
    <div className={`flex-1 p-4 md:p-6 relative h-full flex flex-col justify-between ${showLeftBorder ? 'border-l-[2px] border-black border-dashed' : ''}`}>
        
        {/* Main Content Border Box */}
        <div className="border-[3px] border-black p-4 h-full flex flex-col justify-between relative">
            
            {/* Header: Balance Table & Company Info */}
            <div className="flex justify-between items-start mb-6">
                <div className="text-right">
                    <h3 className="text-base font-bold mb-1">شركة مترو ماركت للتجارة والتوزيع</h3>
                    <p className="text-xs font-bold">الفرع : مخازن الفريش / المركبات ( 6 اكتوبر )</p>
                </div>

                {/* Table & HR Signature Column (Left Side) */}
                <div className="flex flex-col items-center gap-4">
                    <div className="border-[2px] border-black">
                        <div className="flex border-b-[2px] border-black bg-gray-50">
                            {/* Table Header: Right to Left */}
                            <div className="w-14 text-center py-1 font-bold border-l-[2px] border-black text-sm">مسموح</div>
                            <div className="w-14 text-center py-1 font-bold border-l-[2px] border-black text-sm">مستنفذ</div>
                            <div className="w-14 text-center py-1 font-bold text-sm">رصيد</div>
                        </div>
                        <div className="flex h-8">
                            <div className="w-14 border-l-[2px] border-black"></div>
                            <div className="w-14 border-l-[2px] border-black"></div>
                            <div className="w-14"></div>
                        </div>
                    </div>

                    {/* HR Signature - Moved here under the table */}
                    <div className="text-center text-sm font-bold">
                        <p className="mb-2">توقيع شئون العاملين</p>
                        <p className="tracking-widest">.......................</p>
                    </div>
                </div>
            </div>

            {/* Dynamic Title */}
            <div className="flex justify-center mb-6">
                <div className="border-[3px] border-black px-6 py-2 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] bg-white">
                    <h1 className="text-lg font-black text-center">{titleText}</h1>
                </div>
            </div>

            {/* Employee Info */}
            <div className="flex justify-between items-center mb-6 px-2">
                <div className="text-lg font-bold">
                    الاسم : <span className="underline decoration-dotted underline-offset-8 px-2">{employee.name}</span>
                </div>
                <div className="text-lg font-bold">
                    الكود الوظيفي : <span className="font-mono text-lg px-2">{employee.code}</span>
                </div>
            </div>

            {/* Leave Duration */}
            <div className="mb-4 px-2">
                <h4 className="text-lg font-bold mb-3 underline decoration-2 underline-offset-4">
                    مدة الاجازة : <span className="text-base font-black mx-2 inline-block">{durationLabelAddon}</span>
                </h4>
                <div className="flex justify-start gap-12 items-center text-lg font-bold">
                    <div>
                        من : <span className="mx-2 font-mono">{formattedFromDate}</span>
                    </div>
                    <div>
                        الى : <span className="mx-2 font-mono">{formattedToDate}</span>
                    </div>
                </div>
            </div>

            {/* Declaration */}
            <div className="mb-6 px-2 leading-loose text-base font-bold text-justify">
                <p className="mb-3">
                    أقر بأنى أديت عملى لغاية يوم : <span className="mx-2 font-mono inline-block border-b border-dotted border-black min-w-[120px] text-center">{formattedSubmissionDate}</span>
                    وهو اخر يوم عملى قبل قيامى باالجازة وان عنواني
                </p>
                <div className="flex items-center gap-2 mb-3">
                    <span>اثناء الاجازة هو :</span>
                    <span className="flex-1 text-center border-b border-dotted border-black">كما هو بالملف</span>
                </div>
                <div className="flex items-center gap-2">
                    <span>وفى خالل مدة غيابى سيقوم السيد /</span>
                    <span className="min-w-[150px] text-center border-b border-dotted border-black">باقي الزملاء</span>
                    <span>بأنجاز عملى بجانب عمله</span>
                </div>
            </div>

            {/* Date Submission */}
            <div className="flex justify-center mb-8 text-lg font-bold">
                <span>تاريخ تقديم الاجازة</span>
                <span className="mx-4 font-mono">{formattedSubmissionDate}</span>
            </div>

            {/* Signatures */}
            <div className="flex justify-between items-end px-4 mb-4 text-base font-bold">
                <div className="text-center">
                    <p className="mb-12">إمضاء الموظف</p>
                    <p>.............................</p>
                </div>
                
                <div className="text-center">
                    <p className="mb-12">إمضاء الرئيس المباشر</p>
                    <p>.............................</p>
                </div>
            </div>
        </div>
    </div>
  );

  return (
    <div 
        id="leave-request-modal"
        className="fixed inset-0 z-[100] flex flex-col bg-slate-900/95 backdrop-blur-sm overflow-hidden"
    >
      <style>{`
        @media print {
            @page { 
                size: A4 landscape; 
                margin: 0; 
            }
            
            html, body {
                height: 100vh !important;
                width: 100vw !important;
                overflow: hidden !important;
                margin: 0 !important;
                padding: 0 !important;
            }

            body * {
                visibility: hidden;
            }

            #leave-request-modal {
                visibility: visible !important;
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100% !important;
                height: 100% !important;
                z-index: 99999 !important;
                background: white !important;
                margin: 0 !important;
                padding: 0 !important;
                display: flex !important;
                align-items: center;
                justify-content: center;
            }

            #leave-request-modal * {
                visibility: visible !important;
            }

            #printable-content {
                transform: none !important;
                width: 297mm !important;
                height: 210mm !important;
                margin: 0 auto !important;
                box-shadow: none !important;
                position: relative !important;
                top: auto !important;
                left: auto !important;
            }

            .no-print { display: none !important; }
        }
      `}</style>
      
      {/* Header Toolbar (No Print) */}
      <div className="w-full bg-slate-800 border-b border-slate-700 p-4 flex justify-between items-center no-print shrink-0 z-50">
          <div className="flex items-center gap-6">
             <button onClick={onClose} className="flex items-center gap-2 text-slate-300 hover:text-white font-bold transition-colors">
                <ArrowRight className="w-5 h-5" /> رجوع
             </button>
             <div className="h-6 w-px bg-slate-600"></div>
             
             {/* Zoom Controls */}
             <div className="flex items-center gap-3 bg-slate-700/50 rounded-lg p-1.5 border border-slate-600">
                <ZoomOut className="w-4 h-4 text-slate-400" />
                <input 
                  type="range" 
                  min="0.3" 
                  max="1.2" 
                  step="0.05" 
                  value={zoomLevel} 
                  onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                  className="w-32 accent-blue-500 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer"
                />
                <ZoomIn className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-300 font-mono w-12 text-center">{Math.round(zoomLevel * 100)}%</span>
             </div>
          </div>

          <div className="flex gap-3">
            <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold transition-colors shadow-lg shadow-emerald-900/20">
              <FileDown className="w-4 h-4" /> حفظ PDF
            </button>
            <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-colors shadow-lg shadow-blue-900/20">
              <Printer className="w-4 h-4" /> طباعة النموذج
            </button>
          </div>
      </div>

      {/* Scrollable Canvas Area */}
      <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-900/50 p-8 custom-scrollbar relative">
        {/* Printable Content Container with Dynamic Scale */}
        <div 
          id="printable-content" 
          className="bg-white w-[297mm] h-[210mm] shadow-2xl relative flex flex-col overflow-hidden transition-transform duration-200 ease-out origin-center"
          style={{ transform: `scale(${zoomLevel})` }}
        >
            <div className="flex-1 flex flex-row items-stretch p-0 h-full">
                {/* Right Copy */}
                <SingleForm />
                
                {/* Left Copy (with left border acting as separator in flex row) */}
                <SingleForm showLeftBorder={true} />
            </div>
        </div>
      </div>
    </div>
  );
};

export default LeaveRequestForm;
