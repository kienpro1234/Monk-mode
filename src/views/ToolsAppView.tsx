import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Calendar,
  Dices,
  FileText,
  Headphones,
  Languages,
  Moon,
  Pause,
  Play,
  QrCode,
  Ruler,
  Sigma,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { CurrencyToolState, ToolsHubData, UtilityToolId } from '../types/models';
import { CurrencyConverterTool } from '../components/CurrencyConverterTool';
import { ProCalculatorTool } from '../components/tools/ProCalculatorTool';
import { UnitClockTool } from '../components/tools/UnitClockTool';
import { LunarDateTool } from '../components/tools/LunarDateTool';
import { SalaryCalculatorTool } from '../components/tools/SalaryCalculatorTool';
import { AmbientMixerTool } from '../components/tools/AmbientMixerTool';
import { SleepBreathHealthTool } from '../components/tools/SleepBreathHealthTool';
import { ScratchpadTextTool } from '../components/tools/ScratchpadTextTool';
import { QrImageLabTool } from '../components/tools/QrImageLabTool';
import { ChineseQuickTool } from '../components/tools/ChineseQuickTool';
import { DecisionWheelTool } from '../components/tools/DecisionWheelTool';
import { TarotReadingTool } from '../components/tools/TarotReadingTool';
import { ambientAudioEngine } from '../utils/ambientAudioEngine';

interface ToolsAppViewProps {
  data: ToolsHubData;
  onUpdateData: (updater: (prev: ToolsHubData) => ToolsHubData) => void;
  onShowMessage?: (title: string, desc: string, tone?: 'info' | 'seal' | 'danger') => void;
}

interface ToolNavEntry {
  id: UtilityToolId;
  label: string;
  shortDesc: string;
  icon: React.ReactNode;
  badge?: string;
}

const TOOL_GROUPS: Array<{ title: string; items: ToolNavEntry[] }> = [
  {
    title: '⭐ Công Cụ Cốt Lõi',
    items: [
      {
        id: 'CURRENCY',
        label: 'Chuyển Đổi Tiền Tệ',
        shortDesc: 'Tỷ giá live 65+ tiền tệ & Biểu đồ 1D→2Y',
        icon: <ArrowLeftRight size={15} />,
        badge: 'LIVE',
      },
      {
        id: 'PRO_CALC',
        label: 'Máy Tính Khoa Học VIP',
        shortDesc: 'Casio Pro S⇔D, Giải PT/Hệ PT, HEX/BIN & Đồ thị f(x)',
        icon: <Sigma size={15} />,
        badge: 'VIP',
      },
    ],
  },
  {
    title: '🔋 Nhóm 1 — Đời Sống & Tính Toán',
    items: [
      {
        id: 'UNIT_CLOCK',
        label: 'Đơn Vị & Giờ Thế Giới',
        shortDesc: 'Đổi 7 nhóm đơn vị & so sánh múi giờ',
        icon: <Ruler size={15} />,
      },
      {
        id: 'LUNAR_DATE',
        label: 'Lịch Âm–Dương & Đếm Ngược',
        shortDesc: 'Âm lịch VN, Can Chi, mốc HSK / Tết',
        icon: <Calendar size={15} />,
      },
      {
        id: 'SALARY_CALC',
        label: 'Tính Lương Thực Nhận',
        shortDesc: 'Lương CB, phụ cấp, tăng ca 150%/200%/390%, ca đêm & khấu trừ',
        icon: <Calculator size={15} />,
      },
    ],
  },
  {
    title: '🧠 Nhóm 2 — Năng Suất & Sức Khỏe',
    items: [
      {
        id: 'AMBIENT',
        label: 'Âm Thanh Tập Trung',
        shortDesc: 'Trộn mưa, biển, lửa, Brown Noise, Alpha',
        icon: <Headphones size={15} />,
      },
      {
        id: 'WELLNESS',
        label: 'Giấc Ngủ 90p & Nhịp Thở',
        shortDesc: 'Chu kỳ ngủ, thở 4-4-4-4 / 4-7-8, BMI/TDEE',
        icon: <Moon size={15} />,
      },
      {
        id: 'SCRATCHPAD',
        label: 'Sổ Nháp & So Sánh Diff',
        shortDesc: 'Nháp tự lưu, dọn văn bản, đếm chữ Hán/Việt',
        icon: <FileText size={15} />,
      },
    ],
  },
  {
    title: '⚡ Nhóm 3 — Công Việc & Tiếng Trung',
    items: [
      {
        id: 'QR_IMAGE',
        label: 'QR / VietQR & Nén Ảnh',
        shortDesc: 'Tạo VietQR bank, Wi-Fi & nén WebP/JPG',
        icon: <QrCode size={15} />,
      },
      {
        id: 'CHINESE_TOOLS',
        label: 'Tiện Ích Chữ Hán Nhanh',
        shortDesc: 'Giản↔Phồn, tách câu đọc zh-CN, sổ từ mới',
        icon: <Languages size={15} />,
      },
      {
        id: 'WHEEL',
        label: 'Vòng Quay Quyết Định',
        shortDesc: 'Vòng quay ngẫu nhiên, đồng xu & bốc số',
        icon: <Dices size={15} />,
      },
      {
        id: 'TAROT',
        label: 'Bói Bài Tarot 78 Lá',
        shortDesc: 'Trải bài Rider-Waite 78 lá, lật 3D, luận giải & nhật ký',
        icon: <Sparkles size={15} />,
        badge: '78',
      },
    ],
  },
];

export const ToolsAppView: React.FC<ToolsAppViewProps> = ({
  data,
  onUpdateData,
  onShowMessage,
}) => {
  const [ambientPlaying, setAmbientPlaying] = useState(
    () => ambientAudioEngine.getSnapshot().isPlaying
  );

  useEffect(() => {
    return ambientAudioEngine.subscribe(() => {
      setAmbientPlaying(ambientAudioEngine.getSnapshot().isPlaying);
    });
  }, []);

  const handleUpdateCurrency = (updater: (prev: CurrencyToolState) => CurrencyToolState) => {
    onUpdateData((prev) => ({
      ...prev,
      currency: updater(prev.currency),
    }));
  };

  const activeMeta =
    TOOL_GROUPS.flatMap((g) => g.items).find((i) => i.id === data.activeToolId) ||
    TOOL_GROUPS[0].items[0];

  return (
    <div className="tools-app-root">
      {/* Compact Header */}
      <div className="tools-hub-header">
        <div className="tools-hub-brand">
          <div className="tools-hub-icon">
            <Wrench size={18} />
          </div>
          <div>
            <span className="tools-hub-kicker">
              UTILITY TOOLBOX — 12 TIỆN ÍCH ĐA NĂNG ALL-IN-ONE
            </span>
            <h1>🧰 {activeMeta.label}</h1>
          </div>
        </div>

        <div className="tools-hub-nav">
          <span className="ut-muted-hint" style={{ fontSize: 12.5 }}>
            {activeMeta.shortDesc}
          </span>
          {ambientPlaying && (
            <button
              type="button"
              className="tools-ambient-live-pill"
              onClick={() => ambientAudioEngine.togglePlay()}
              title="Âm thanh tập trung đang phát — Bấm để tạm dừng"
            >
              <span className="cur-live-dot is-ok" />
              <span>🎧 Đang phát âm nền</span>
              <Pause size={12} />
            </button>
          )}
          {!ambientPlaying && data.activeToolId !== 'AMBIENT' && (
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => ambientAudioEngine.play()}
              title="Bật nhanh âm thanh tập trung nền"
            >
              <Play size={11} /> Bật nhạc nền học
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Utility Shell: Grouped Sidebar + Spacious Tool Workspace */}
      <div className="tools-shell-layout">
        <aside className="tools-sidebar">
          {TOOL_GROUPS.map((grp) => (
            <div key={grp.title} className="tools-side-group">
              <div className="tools-side-group-title">{grp.title}</div>
              {grp.items.map((item) => {
                const isActive = data.activeToolId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`tools-side-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() =>
                      onUpdateData((prev) => ({
                        ...prev,
                        activeToolId: item.id,
                      }))
                    }
                  >
                    <span className="tools-side-btn-ic">{item.icon}</span>
                    <span className="tools-side-btn-label">{item.label}</span>
                    {item.id === 'AMBIENT' && ambientPlaying ? (
                      <span className="cur-live-dot is-ok" />
                    ) : item.badge ? (
                      <span className="tools-hub-pill-tag">{item.badge}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="tools-main-workspace">
          {data.activeToolId === 'CURRENCY' && (
            <CurrencyConverterTool
              state={data.currency}
              onUpdateState={handleUpdateCurrency}
              onShowMessage={onShowMessage}
            />
          )}

          {data.activeToolId === 'PRO_CALC' && (
            <ProCalculatorTool
              history={data.calcHistory || []}
              onChangeHistory={(next) =>
                onUpdateData((prev) => ({ ...prev, calcHistory: next }))
              }
            />
          )}

          {data.activeToolId === 'UNIT_CLOCK' && <UnitClockTool />}

          {data.activeToolId === 'LUNAR_DATE' && (
            <LunarDateTool
              countdowns={data.countdowns || []}
              onChangeCountdowns={(next) =>
                onUpdateData((prev) => ({ ...prev, countdowns: next }))
              }
            />
          )}

          {(data.activeToolId === 'SALARY_CALC' || data.activeToolId === 'SMART_CALC') && (
            <SalaryCalculatorTool
              config={data.salaryConfig}
              records={data.salaryRecords || []}
              onChangeConfig={(next) =>
                onUpdateData((prev) => ({ ...prev, salaryConfig: next }))
              }
              onChangeRecords={(next) =>
                onUpdateData((prev) => ({ ...prev, salaryRecords: next }))
              }
              onShowMessage={onShowMessage}
            />
          )}

          {data.activeToolId === 'AMBIENT' && <AmbientMixerTool />}

          {data.activeToolId === 'WELLNESS' && <SleepBreathHealthTool />}

          {data.activeToolId === 'SCRATCHPAD' && (
            <ScratchpadTextTool
              tabs={data.scratchpads || []}
              activeTabId={data.activeScratchpadId || 'pad-1'}
              onChangeTabs={(nextTabs, nextActiveId) =>
                onUpdateData((prev) => ({
                  ...prev,
                  scratchpads: nextTabs,
                  activeScratchpadId: nextActiveId,
                }))
              }
            />
          )}

          {data.activeToolId === 'QR_IMAGE' && <QrImageLabTool />}

          {data.activeToolId === 'CHINESE_TOOLS' && (
            <ChineseQuickTool
              vocabNotes={data.chineseVocabNotes || []}
              onChangeVocab={(next) =>
                onUpdateData((prev) => ({ ...prev, chineseVocabNotes: next }))
              }
            />
          )}

          {data.activeToolId === 'WHEEL' && (
            <DecisionWheelTool
              options={
                data.wheelOptions || [
                  'Cơm tấm',
                  'Phở bò',
                  'Bún chả',
                  'Bánh mì',
                  'Cơm gà',
                  'Lẩu / Nướng',
                ]
              }
              onChangeOptions={(next) =>
                onUpdateData((prev) => ({ ...prev, wheelOptions: next }))
              }
            />
          )}

          {data.activeToolId === 'TAROT' && (
            <TarotReadingTool
              readings={data.tarotReadings || []}
              onChangeReadings={(next) =>
                onUpdateData((prev) => ({ ...prev, tarotReadings: next }))
              }
              onShowMessage={onShowMessage}
            />
          )}
        </main>
      </div>
    </div>
  );
};
