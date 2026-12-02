import { useCallback, useEffect, useState } from 'react';
import { fetchBookingGate } from '../api/bookingQueue';

// 서버가 다음 조회 간격(nextPollSeconds)을 안 줄 때 쓰는 기본값
const DEFAULT_POLL_SECONDS = 2;

// 좌석 선택 화면의 예매 관문: 오픈 전 / 대기 중 / 입장 / 바로 예매.
// 대기 중이면 서버가 알려 준 간격(입장이 가까우면 2초, 멀면 5~10초)마다 다시 확인
export function useBookingGate(scheduleId) {
  const [status, setStatus] = useState({ state: 'LOADING' });

  const refresh = useCallback(() => fetchBookingGate(scheduleId).then(setStatus), [scheduleId]);

  useEffect(() => {
    let active = true;
    fetchBookingGate(scheduleId).then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [scheduleId]);

  // 응답이 올 때마다(status가 바뀔 때마다) 다음 조회를 한 번 예약함.
  // 고정 2초 setInterval이면 1만 명이 초당 5,000번 묻지만, 서버 안내를 따르면 약 74% 줄어듦 (백엔드 README 21번)
  useEffect(() => {
    if (status.state !== 'WAITING') return undefined;
    const seconds = status.nextPollSeconds ?? DEFAULT_POLL_SECONDS;
    const timer = setTimeout(refresh, seconds * 1000);
    return () => clearTimeout(timer);
  }, [status, refresh]);

  return { ...status, refresh };
}
