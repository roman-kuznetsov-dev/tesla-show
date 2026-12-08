'use client';

import { useReducer, useState } from 'react';
import { baseSteps, windowsStep, QuizStep } from '@/data/quiz';
import { ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { IMaskInput } from 'react-imask';

type State = {
  step: number;
  answers: Record<string, string>;
  status: 'idle' | 'submitting' | 'success' | 'error';
  errorMessage?: string;
};

type Action =
  | { type: 'ANSWER'; questionId: string; value: string }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_ERROR'; message: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ANSWER':
      return { ...state, answers: { ...state.answers, [action.questionId]: action.value } };
    case 'NEXT_STEP':
      return { ...state, step: state.step + 1 };
    case 'PREV_STEP':
      return { ...state, step: Math.max(0, state.step - 1) };
    case 'SUBMIT_START':
      return { ...state, status: 'submitting', errorMessage: undefined };
    case 'SUBMIT_SUCCESS':
      return { ...state, status: 'success' };
    case 'SUBMIT_ERROR':
      return { ...state, status: 'error', errorMessage: action.message };
    default:
      return state;
  }
}

export default function Quiz() {
  const [state, dispatch] = useReducer(reducer, {
    step: 0,
    answers: {},
    status: 'idle',
  });

  // Локальный стейт для формы
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [exactDate, setExactDate] = useState('');
  const [approxMonth, setApproxMonth] = useState('');

  // Формируем актуальный список вопросов
  const currentSteps: QuizStep[] = [...baseSteps];
  const venueAnswer = state.answers['venue'];
  if (venueAnswer && venueAnswer !== 'На природе / open air') {
    currentSteps.push(windowsStep);
  }

  const totalSteps = currentSteps.length;
  const isContactStep = state.step === totalSteps;
  const currentQuestion = !isContactStep ? currentSteps[state.step] : null;

  const handleSelect = (questionId: string, value: string) => {
    dispatch({ type: 'ANSWER', questionId, value });
    setTimeout(() => { dispatch({ type: 'NEXT_STEP' }); }, 250);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) return; // Защита на UI

    dispatch({ type: 'SUBMIT_START' });

    try {
      // Превращаем ответы в массив для API
      const answersArray = Object.entries(state.answers).map(([key, val], index) => ({
        questionId: key,
        answer: val,
        order: index,
      }));

      const body = {
        name,
        phone,
        comment,
        consent,
        answers: answersArray,
        idempotencyKey: crypto.randomUUID(),
      };

      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка при отправке');
      }

      dispatch({ type: 'SUBMIT_SUCCESS' });
    } catch (err) {
      dispatch({
        type: 'SUBMIT_ERROR',
        message: err instanceof Error ? err.message : 'Неизвестная ошибка',
      });
    }
  };

  // --- Рендер: Успех ---
  if (state.status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center animate-in fade-in zoom-in duration-500">
        <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
        <h3 className="text-2xl font-bold mb-2">Заявка отправлена!</h3>
        <p className="text-muted">Спасибо! Мы свяжемся с вами в ближайшее время.</p>
      </div>
    );
  }

  // --- Рендер: Форма контактов ---
  if (isContactStep) {
    return (
      <div className="flex flex-col min-h-[450px]">
        <div className="w-full bg-white/10 h-1 mb-8 rounded-full overflow-hidden">
          <div className="bg-primary h-full w-full transition-all duration-300" />
        </div>

        <div className="flex-1">
          <span className="text-primary text-sm font-medium mb-2 block">Последний шаг</span>
          <h3 className="text-xl md:text-2xl font-bold mb-4">Куда вам позвонить?</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Ваше имя"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full p-4 rounded-xl bg-background border border-white/10 focus:border-primary outline-none text-base"
            />
            
            <IMaskInput
              mask="+7 (000) 000-00-00"
              value={phone}
              unmask={true} // Отдает чистое значение без скобок
              onAccept={(value: string) => setPhone(value)}
              placeholder="+7 (999) 123-45-67"
              required
              className="w-full p-4 rounded-xl bg-background border border-white/10 focus:border-primary outline-none text-base"
            />

            <textarea
              placeholder="Комментарий (необязательно)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="w-full p-4 rounded-xl bg-background border border-white/10 focus:border-primary outline-none resize-none text-base"
            />

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
                className="mt-1 w-5 h-5 rounded border-white/20 text-primary focus:ring-primary focus:ring-offset-0 bg-background"
              />
              <span className="text-sm text-muted leading-tight group-hover:text-white transition-colors">
                Я согласен на обработку персональных данных
              </span>
            </label>

            {state.status === 'error' && (
              <p className="text-red-400 text-sm">{state.errorMessage}</p>
            )}

            <button
              type="submit"
              disabled={state.status === 'submitting' || !consent || !name || !phone}
              className="w-full py-4 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-base"
            >
              {state.status === 'submitting' ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Отправка...</>
              ) : (
                'Отправить заявку'
              )}
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => dispatch({ type: 'PREV_STEP' })}
          className="mt-6 text-sm text-muted hover:text-white flex items-center justify-center gap-2 transition-colors py-3"
        >
          <ArrowLeft className="w-4 h-4" /> Вернуться к вопросам
        </button>
      </div>
    );
  }

  // --- Рендер: Вопрос ---
  if (currentQuestion) {
  const currentAnswer = state.answers[currentQuestion.id];

  // Если это вопрос про дату, показываем особый интерфейс
  if (currentQuestion.id === 'eventDate') {
    return (
      <div className="flex flex-col min-h-[450px]">
        <div className="w-full bg-white/10 h-1 mb-8 rounded-full overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-500"
            style={{ width: `${(state.step / totalSteps) * 100}%` }}
          />
        </div>

        <div className="flex-1">
          <span className="text-primary text-sm font-medium mb-2 block">
            Шаг {state.step + 1} из {totalSteps}
          </span>
          <h3 className="text-xl md:text-2xl font-bold mb-6">{currentQuestion.title}</h3>

          <div className="space-y-3">
            {currentQuestion.options?.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  dispatch({ type: 'ANSWER', questionId: currentQuestion.id, value: opt.value });
                  // Не переходим сразу, ждем ввода даты/месяца
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 min-h-[56px] text-base ${
                  currentAnswer === opt.value
                    ? 'border-primary bg-primary/10'
                    : 'border-white/10 hover:border-primary/40 hover:bg-white/5'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Календарь */}
          {currentAnswer === 'Точная дата известна' && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <label className="text-sm text-muted mb-2 block">Выберите дату:</label>
              <input
                type="date"
                value={exactDate}
                onChange={(e) => {
                  setExactDate(e.target.value);
                  dispatch({ type: 'ANSWER', questionId: 'eventDateExact', value: e.target.value });
                }}
                className="w-full p-4 rounded-xl bg-background border border-white/10 focus:border-primary outline-none text-base"
              />
            </div>
          )}

          {/* Выпадающий список месяцев */}
          {currentAnswer === 'Примерный месяц' && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <label className="text-sm text-muted mb-2 block">Выберите месяц:</label>
              <select
                value={approxMonth}
                onChange={(e) => {
                  setApproxMonth(e.target.value);
                  dispatch({ type: 'ANSWER', questionId: 'eventDateMonth', value: e.target.value });
                }}
                className="w-full p-4 rounded-xl bg-background border border-white/10 focus:border-primary outline-none text-base"
              >
                <option value="">-- Выберите месяц --</option>
                {['Январь 2027', 'Февраль 2027', 'Март 2027', 'Апрель 2027', 'Май 2027', 'Июнь 2027', 'Июль 2027', 'Август 2027', 'Сентябрь 2027', 'Октябрь 2027', 'Ноябрь 2027', 'Декабрь 2027'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}

          {/* Кнопка Далее (появляется только если дата выбрана, или если выбрано "Дата не выбрана") */}
          {(currentAnswer === 'Дата не выбрана' || exactDate || approxMonth) && (
            <button
              onClick={() => dispatch({ type: 'NEXT_STEP' })}
              className="mt-6 w-full py-4 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors text-base animate-in fade-in"
            >
              Далее
            </button>
          )}
        </div>

        {state.step > 0 && (
          <button
            onClick={() => dispatch({ type: 'PREV_STEP' })}
            className="mt-6 text-sm text-muted hover:text-white flex items-center justify-center gap-2 transition-colors py-3"
          >
            <ArrowLeft className="w-4 h-4" /> Назад
          </button>
        )}
      </div>
    );
  }

  // Обычный рендер для остальных вопросов
  return (
    <div className="flex flex-col min-h-[450px]">
      <div className="w-full bg-white/10 h-1 mb-8 rounded-full overflow-hidden">
        <div
          className="bg-primary h-full transition-all duration-500"
          style={{ width: `${(state.step / totalSteps) * 100}%` }}
        />
      </div>

      <div className="flex-1">
        <span className="text-primary text-sm font-medium mb-2 block">
          Шаг {state.step + 1} из {totalSteps}
        </span>
        <h3 className="text-xl md:text-2xl font-bold mb-6">{currentQuestion.title}</h3>

        <div className="space-y-3">
          {currentQuestion.options?.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleSelect(currentQuestion.id, opt.value)}
              className={`w-full text-left p-4 rounded-xl border transition-all duration-200 min-h-[56px] text-base ${
                currentAnswer === opt.value
                  ? 'border-primary bg-primary/10'
                  : 'border-white/10 hover:border-primary/40 hover:bg-white/5'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {state.step > 0 && (
        <button
          onClick={() => dispatch({ type: 'PREV_STEP' })}
          className="mt-6 text-sm text-muted hover:text-white flex items-center justify-center gap-2 transition-colors py-3"
        >
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
      )}
    </div>
  );
}

  return null;
}