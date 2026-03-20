/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Calculator, Utensils, Activity, Syringe, Info, AlertCircle, Loader2 } from 'lucide-react';
import { GoogleGenAI, Type } from '@google/genai';

export default function App() {
  const [currentBg, setCurrentBg] = useState<number | ''>('');
  const [targetBg, setTargetBg] = useState<number | ''>(120);
  const [correctionFactor, setCorrectionFactor] = useState<number | ''>('');
  const [carbRatio, setCarbRatio] = useState<number | ''>('');
  const [mealDescription, setMealDescription] = useState('');

  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    carbs: number;
    calories: number;
    items: { name: string; carbs: number; calories: number }[];
    foodDetails: string;
    mealInsulin: number;
    correctionInsulin: number;
    totalInsulin: number;
  } | null>(null);

  const handleCalculate = async () => {
    if (currentBg === '' || targetBg === '' || correctionFactor === '' || carbRatio === '' || !mealDescription.trim()) {
      setError('모든 항목을 입력해주세요.');
      return;
    }

    setIsCalculating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `다음 식단을 먹는 6세 소아당뇨 환자를 위해 영양성분을 분석해주세요. 식단: ${mealDescription}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              totalCarbohydrates: { type: Type.NUMBER, description: "총 탄수화물 (g)" },
              totalCalories: { type: Type.NUMBER, description: "총 칼로리 (kcal)" },
              items: {
                type: Type.ARRAY,
                description: "개별 음식 항목별 영양성분",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: "음식 이름" },
                    carbs: { type: Type.NUMBER, description: "탄수화물 (g)" },
                    calories: { type: Type.NUMBER, description: "칼로리 (kcal)" }
                  },
                  required: ["name", "carbs", "calories"]
                }
              },
              foodDetails: { type: Type.STRING, description: "식단 분석 상세 내용 (전체적인 평가 등)" }
            },
            required: ["totalCarbohydrates", "totalCalories", "items", "foodDetails"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("AI 응답이 없습니다.");

      const data = JSON.parse(text);
      const carbs = data.totalCarbohydrates;

      const mealInsulin = carbs / Number(carbRatio);
      const correctionInsulin = (Number(currentBg) - Number(targetBg)) / Number(correctionFactor);
      const totalInsulin = Math.max(0, mealInsulin + correctionInsulin);

      setResult({
        carbs,
        calories: data.totalCalories,
        items: data.items,
        foodDetails: data.foodDetails,
        mealInsulin,
        correctionInsulin,
        totalInsulin
      });
    } catch (err) {
      console.error(err);
      setError('계산 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 font-sans text-slate-100">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex items-center space-x-3 mb-8">
          <div className="p-3 bg-blue-900/50 text-blue-400 rounded-xl">
            <Syringe className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-50">소미당뇨 인슐린 계산기</h1>
            <p className="text-slate-400 text-sm">6세 소미 맞춤형 식단 및 인슐린 계산</p>
          </div>
        </header>

        {/* Inputs */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-4">
            <Activity className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-slate-100">혈당 및 지수 입력</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300">현재 혈당 (mg/dL)</label>
              <input 
                type="number" 
                value={currentBg} 
                onChange={e => setCurrentBg(e.target.value ? Number(e.target.value) : '')} 
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder-slate-600" 
                placeholder="예: 180" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300">목표 혈당 (mg/dL)</label>
              <input 
                type="number" 
                value={targetBg} 
                onChange={e => setTargetBg(e.target.value ? Number(e.target.value) : '')} 
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder-slate-600" 
                placeholder="예: 120" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300">교정 지수 (ISF)</label>
              <input 
                type="number" 
                value={correctionFactor} 
                onChange={e => setCorrectionFactor(e.target.value ? Number(e.target.value) : '')} 
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder-slate-600" 
                placeholder="예: 50" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300">탄수화물 비 (g/U)</label>
              <input 
                type="number" 
                value={carbRatio} 
                onChange={e => setCarbRatio(e.target.value ? Number(e.target.value) : '')} 
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder-slate-600" 
                placeholder="예: 15" 
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-4">
            <Utensils className="w-5 h-5 text-orange-400" />
            <h2 className="text-lg font-semibold text-slate-100">식단 입력</h2>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300">소미가 먹을 식단을 자세히 적어주세요</label>
            <textarea 
              value={mealDescription} 
              onChange={e => setMealDescription(e.target.value)} 
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none transition-all min-h-[100px] resize-none placeholder-slate-600" 
              placeholder="예: 쌀밥 반공기, 계란말이 3조각, 김, 사과 반쪽" 
            />
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-900/30 border border-red-800/50 text-red-400 rounded-xl flex items-center space-x-2 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <button 
          onClick={handleCalculate} 
          disabled={isCalculating} 
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-sm transition-all flex items-center justify-center space-x-2 disabled:opacity-70"
        >
          {isCalculating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Calculator className="w-5 h-5" />}
          <span>{isCalculating ? 'AI가 식단을 분석하고 계산 중입니다...' : '인슐린 투여량 계산하기'}</span>
        </button>

        {/* Results */}
        {result && (
          <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-4">
              <Info className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-semibold text-slate-100">계산 결과</h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-orange-900/20 rounded-xl border border-orange-800/50">
                <p className="text-sm text-orange-400 font-medium mb-1">총 예상 탄수화물</p>
                <p className="text-2xl font-bold text-orange-300">{result.carbs}g</p>
              </div>
              <div className="p-4 bg-orange-900/20 rounded-xl border border-orange-800/50">
                <p className="text-sm text-orange-400 font-medium mb-1">총 예상 칼로리</p>
                <p className="text-2xl font-bold text-orange-300">{result.calories} kcal</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-slate-300 px-1">개별 항목 분석</h3>
              <div className="space-y-2">
                {result.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-slate-950 border border-slate-800 rounded-lg">
                    <span className="text-slate-200">{item.name}</span>
                    <div className="text-right">
                      <span className="text-orange-400 font-medium">{item.carbs}g</span>
                      <span className="text-slate-500 text-xs ml-2">{item.calories} kcal</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl text-sm text-slate-300 leading-relaxed border border-slate-800">
              <strong className="text-slate-100">종합 분석:</strong> {result.foodDetails}
            </div>

            <div className="space-y-3 pt-4">
              <div className="flex justify-between items-center p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-300">식사 인슐린 <span className="text-xs text-slate-500 ml-1">(탄수화물 ÷ 탄수화물비)</span></span>
                <span className="font-semibold text-slate-100">{result.mealInsulin.toFixed(1)} U</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-300">교정 인슐린 <span className="text-xs text-slate-500 ml-1">((현재혈당 - 목표혈당) ÷ 교정지수)</span></span>
                <span className="font-semibold text-slate-100">{result.correctionInsulin.toFixed(1)} U</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-blue-900/20 rounded-xl border border-blue-800/50">
                <span className="text-blue-400 font-semibold">총 투여 인슐린</span>
                <span className="text-2xl font-bold text-blue-300">{result.totalInsulin.toFixed(1)} U</span>
              </div>
            </div>

            <div className="flex items-start space-x-2 text-xs text-slate-400 bg-slate-950 border border-slate-800 p-3 rounded-lg mt-4">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>본 계산 결과는 AI가 추정한 탄수화물 수치를 기반으로 하므로 실제와 다를 수 있습니다. 반드시 보호자 및 의료진의 최종 확인 후 투약하시기 바랍니다.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
