// 현재 단계 추적
let currentStep = 1;
const totalSteps = 5;

// 문의 제출 중복 방지 (클릭 즉시 잠금)
let isInquirySubmitting = false;

// SQL 인젝션 방지: SELECT, AND, SLEEP 키워드 및 특수문자 필터링
function sanitizeInput(value) {
    if (!value || typeof value !== 'string') return value;
    
    // SQL 인젝션 키워드 검사 (대소문자 무시)
    const sqlKeywords = /\b(SELECT|AND|SLEEP|UNION|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|SCRIPT|SCRIPT>|SCRIPT<|SCRIPT\/|SCRIPT\\|SCRIPT\*|SCRIPT\?|SCRIPT\#|SCRIPT\!|SCRIPT\@|SCRIPT\$|SCRIPT\%|SCRIPT\^|SCRIPT\&|SCRIPT\*|SCRIPT\(|SCRIPT\)|SCRIPT\-|SCRIPT\_|SCRIPT\+|SCRIPT\=|SCRIPT\{|SCRIPT\}|SCRIPT\[|SCRIPT\]|SCRIPT\||SCRIPT\\|SCRIPT\:|SCRIPT\;|SCRIPT\"|SCRIPT\'|SCRIPT\<|SCRIPT\>|SCRIPT\,|SCRIPT\.|SCRIPT\?|SCRIPT\/|SCRIPT\~|SCRIPT\`)\b/gi;
    
    // 특수문자 검사 (SQL 인젝션에 사용되는 문자들)
    const dangerousChars = /["'\\;<>]/g;
    
    if (sqlKeywords.test(value) || dangerousChars.test(value)) {
        return null; // 위험한 입력 감지
    }
    
    return value.trim();
}

// 전화번호 숫자만 허용 검증
function validatePhoneInput(event) {
    const input = event.target;
    const value = input.value;
    
    // 숫자가 아닌 문자가 입력되면
    if (event.key && !/[0-9]/.test(event.key) && !['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        showAlertModal('숫자만 입력 가능합니다.');
        return false;
    }
    
    // 입력 후에도 숫자가 아닌 문자가 있으면 제거
    const numericOnly = value.replace(/[^0-9]/g, '');
    if (value !== numericOnly) {
        input.value = numericOnly;
        showAlertModal('숫자만 입력 가능합니다.');
    }
    
    return true;
}

function ensureLoadingOverlay() {
    let overlay = document.getElementById('loadingOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'loadingOverlay';
    overlay.className = 'loading-overlay hidden';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.setAttribute('aria-busy', 'true');
    overlay.innerHTML =
        '<div class="loading-box">' +
            '<div class="loading-title">문의 접수 중입니다</div>' +
            '<div class="loading-bar" aria-hidden="true"><div class="loading-bar-fill"></div></div>' +
            '<div class="loading-sub" id="loadingText">처리 중...</div>' +
        '</div>';
    document.body.appendChild(overlay);
    return overlay;
}

function showLoadingOverlay(message = 'AI 견적 비교 중') {
    const overlay = ensureLoadingOverlay();
    const textEl = document.getElementById('loadingText');
    if (textEl) textEl.textContent = message;

    overlay.classList.remove('hidden');
    document.body.classList.add('is-loading');
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (!overlay) return;

    overlay.classList.add('hidden');
    document.body.classList.remove('is-loading');
}

function setStep5SubmitDisabled(disabled) {
    const btn = document.querySelector('.step05-inner .cta-btn');
    if (!btn) return;

    btn.classList.toggle('is-disabled', disabled);
    btn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
}

/** 문의 제출 시작: 즉시 로딩+잠금. 이미 제출 중이면 false */
function beginInquirySubmit(message) {
    if (isInquirySubmitting) return false;
    isInquirySubmitting = true;
    setStep5SubmitDisabled(true);
    showLoadingOverlay(message || '문의 접수 중입니다');
    return true;
}

/** 실패 시에만 잠금 해제. 성공 시에는 재제출 불가 유지 */
function endInquirySubmit(unlock) {
    hideLoadingOverlay();
    if (unlock) {
        isInquirySubmitting = false;
        setStep5SubmitDisabled(false);
    }
}

// 이미지/비디오 순차 재생 (비디오는 끝까지 재생 후 다음으로 전환)
let gif1 = document.getElementById('gif1');
let gif2 = document.getElementById('gif2');
let img3 = document.getElementById('img3');
let currentIndex = 0;
const images = [];
let imageTimeout = null; // h-3.jpg 표시 타이머

function initImages() {
    // 이미지/비디오 요소 확인
    if (!gif1 || !gif2 || !img3) {
        console.error('이미지/비디오 요소를 찾을 수 없습니다.');
        // 재시도
        setTimeout(initImages, 200);
        return;
    }
    
    images[0] = gif1;
    images[1] = gif2;
    images[2] = img3;
    
    // 모든 이미지/비디오를 항상 로드하고 표시하도록 설정
    images.forEach((media, index) => {
        // 요소가 항상 DOM에 존재하도록 보장
        media.style.display = 'block';
        media.style.position = 'absolute';
        
        // 비디오의 경우 ended 이벤트 리스너 추가
        if (media.tagName === 'VIDEO') {
            media.addEventListener('ended', function() {
                // 비디오가 끝나면 다음으로 전환
                nextMedia();
            });
            
            // 비디오 로드
            media.load();
        }
    });
    
    // 첫 번째 비디오 즉시 표시 및 재생
    showImage(0);
}

// 다음 미디어로 전환
function nextMedia() {
    // 현재 타이머가 있으면 클리어
    if (imageTimeout) {
        clearTimeout(imageTimeout);
        imageTimeout = null;
    }
    
    // 다음 인덱스로 이동
    currentIndex = (currentIndex + 1) % images.length;
    
    const nextMedia = images[currentIndex];
    
    // 다음 미디어 표시
    showImage(currentIndex);
    
    // 이미지인 경우 (h-3.jpg) 일정 시간 후 다시 첫 번째 비디오로
    if (nextMedia.tagName === 'IMG') {
        imageTimeout = setTimeout(() => {
            currentIndex = 0;
            showImage(0);
        }, 3000); // 3초 후 다시 h-1.mp4로
    }
}

function showImage(index) {
    images.forEach((media, i) => {
        if (i === index) {
            media.classList.add('active');
            media.style.opacity = '1';
            media.style.visibility = 'visible';
            media.style.zIndex = '10';
            // 비디오인 경우 처음부터 재생
            if (media.tagName === 'VIDEO') {
                media.currentTime = 0; // 처음부터 재생
                media.play().catch(e => {
                    console.log('비디오 재생 실패:', e);
                });
            }
        } else {
            media.classList.remove('active');
            media.style.opacity = '0';
            media.style.visibility = 'hidden';
            media.style.zIndex = '1';
            // 비디오인 경우 일시정지 및 처음으로 리셋
            if (media.tagName === 'VIDEO') {
                media.pause();
                media.currentTime = 0;
            }
        }
    });
    updatePagination(index);
}

// 페이지네이션 업데이트
function updatePagination(index) {
    const bullets = document.querySelectorAll('.swiper-pagination-bullet');
    bullets.forEach((bullet, i) => {
        if (i === index) {
            bullet.classList.add('swiper-pagination-bullet-active');
        } else {
            bullet.classList.remove('swiper-pagination-bullet-active');
        }
    });
}

// DOM 로드 완료 후 초기화
document.addEventListener('DOMContentLoaded', function() {
    // 이미지 초기화
    setTimeout(() => {
        initImages();
    }, 100);
    
    // 전화번호 입력란 숫자만 허용
    const phoneInput = document.getElementById('user_phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            const value = e.target.value;
            const numericOnly = value.replace(/[^0-9]/g, '');
            if (value !== numericOnly) {
                e.target.value = numericOnly;
                showAlertModal('숫자만 입력 가능합니다.');
            }
        });
        
        phoneInput.addEventListener('keypress', function(e) {
            if (!/[0-9]/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                e.preventDefault();
                showAlertModal('숫자만 입력 가능합니다.');
            }
        });
        
        phoneInput.addEventListener('paste', function(e) {
            e.preventDefault();
            const pastedText = (e.clipboardData || window.clipboardData).getData('text');
            const numericOnly = pastedText.replace(/[^0-9]/g, '');
            if (pastedText !== numericOnly) {
                showAlertModal('숫자만 입력 가능합니다.');
            }
            e.target.value = numericOnly;
        });
    }
    
    // 개인정보 전문보기 클릭 이벤트
    const privacyBtn = document.querySelector('.pop-privacy');
    if (privacyBtn) {
        privacyBtn.addEventListener('click', function(e) {
            e.preventDefault();
            document.getElementById('privacyModal').classList.remove('hidden');
        });
    }
    
    // 모달 외부 클릭 시 닫기
    const privacyModal = document.getElementById('privacyModal');
    if (privacyModal) {
        privacyModal.addEventListener('click', function(e) {
            if (e.target === privacyModal) {
                closePrivacyModal();
            }
        });
    }
    
    // Alert 모달 외부 클릭 시 닫기
    const alertModal = document.getElementById('alertModal');
    if (alertModal) {
        alertModal.addEventListener('click', function(e) {
            if (e.target === alertModal) {
                closeAlertModal();
            }
        });
    }
});

// 에러 상태 제거 함수
function removeErrorState(step) {
    switch(step) {
        case 2:
            document.querySelectorAll('input[name="wr_7"] + label').forEach(label => {
                label.classList.remove('error');
            });
            break;
        case 3:
            document.querySelectorAll('input[name="wr_3"] + label').forEach(label => {
                label.classList.remove('error');
            });
            break;
        case 4:
            document.getElementById('user_car')?.classList.remove('error');
            break;
        case 5:
            document.getElementById('user_name')?.classList.remove('error');
            document.getElementById('user_phone')?.classList.remove('error');
            break;
    }
}

// Validation 함수들
function validateStep02() {
    removeErrorState(2);
    const selected = document.querySelector('input[name="wr_7"]:checked');
    if (!selected) {
        document.querySelectorAll('input[name="wr_7"] + label').forEach(label => {
            label.classList.add('error');
        });
        showAlertModal('소속 구분을 선택해주세요.');
        return false;
    }
    return true;
}

function validateStep03() {
    removeErrorState(3);
    const selected = document.querySelector('input[name="wr_3"]:checked');
    if (!selected) {
        document.querySelectorAll('input[name="wr_3"] + label').forEach(label => {
            label.classList.add('error');
        });
        showAlertModal('차량 유형을 선택해주세요.');
        return false;
    }
    return true;
}

function validateStep04() {
    removeErrorState(4);
    const carNameInput = document.getElementById('user_car');
    const carName = carNameInput.value.trim();
    
    if (!carName) {
        carNameInput.classList.add('error');
        showAlertModal('차량명을 입력해주세요.');
        carNameInput.focus();
        return false;
    }
    if (carName.length < 2) {
        carNameInput.classList.add('error');
        showAlertModal('차량명을 정확히 입력해주세요.');
        carNameInput.focus();
        return false;
    }
    
    // SQL 인젝션 검증
    const sanitized = sanitizeInput(carName);
    if (sanitized === null) {
        carNameInput.classList.add('error');
        showAlertModal('입력하신 내용에 허용되지 않은 문자가 포함되어 있습니다.\n차량명을 다시 입력해주세요.');
        carNameInput.focus();
        return false;
    }

    if (typeof isInvalidCarNameText === 'function' && isInvalidCarNameText(sanitized)) {
        carNameInput.classList.add('error');
        showAlertModal('차량명을 정확히 입력해주세요.\n(예: K8, EV6, 쏘렌토)\n형식이 맞지 않으면 다음 단계로 넘어갈 수 없습니다.');
        carNameInput.focus();
        return false;
    }

    if (typeof hasBannedWord === 'function' && hasBannedWord(sanitized)) {
        carNameInput.classList.add('error');
        showAlertModal('차량명에 부적절한 단어가 포함되어 있습니다.\n차량명을 다시 입력해주세요.');
        carNameInput.focus();
        return false;
    }
    
    return true;
}

function validateStep05() {
    removeErrorState(5);
    const userNameInput = document.getElementById('user_name');
    const userPhoneInput = document.getElementById('user_phone');
    const userName = userNameInput.value.trim();
    const userPhone = userPhoneInput.value.trim();
    const privacyAgree = document.getElementById('c_privacy').checked;
    
    if (!userName) {
        userNameInput.classList.add('error');
        showAlertModal('성함을 입력해주세요.');
        userNameInput.focus();
        return false;
    }
    
    // 이름 SQL 인젝션 검증
    const sanitizedName = sanitizeInput(userName);
    if (sanitizedName === null) {
        userNameInput.classList.add('error');
        showAlertModal('입력하신 내용에 허용되지 않은 문자가 포함되어 있습니다.\n성함을 다시 입력해주세요.');
        userNameInput.focus();
        return false;
    }
    
    if (!userPhone) {
        userPhoneInput.classList.add('error');
        showAlertModal('연락처를 입력해주세요.');
        userPhoneInput.focus();
        return false;
    }
    
    // 연락처 형식 검증 (국내 휴대폰: 01x + 11자리)
    const phonePattern = /^01[016789][0-9]{8}$/;
    const phoneNumber = userPhone.replace(/[^0-9]/g, '');
    if (!phonePattern.test(phoneNumber)) {
        userPhoneInput.classList.add('error');
        showAlertModal('올바른 연락처를 입력해주세요.\n(휴대폰 번호 11자리: 010, 011, 016~019)');
        userPhoneInput.focus();
        return false;
    }
    
    if (!privacyAgree) {
        showAlertModal('개인정보 수집 및 이용에 동의해주세요.');
        document.getElementById('c_privacy').focus();
        return false;
    }
    
    return true;
}

function validateStep06() {
    removeErrorState(6);
    const callTimeInput = document.getElementById('user_time');
    const callTime = callTimeInput.value.trim();
    
    if (!callTime) {
        callTimeInput.classList.add('error');
        showAlertModal('통화 가능시간을 입력해주세요.');
        callTimeInput.focus();
        return false;
    }
    if (callTime.length < 3) {
        callTimeInput.classList.add('error');
        showAlertModal('통화 가능시간을 정확히 입력해주세요.');
        callTimeInput.focus();
        return false;
    }
    return true;
}

// 다음 단계로 이동 (Validation 포함)
async function nextButton() {
    // Step 5(문의 신청): 클릭 즉시 로딩/잠금으로 중복 제출 차단
    if (currentStep === 5) {
        if (!beginInquirySubmit('AI 견적 비교 중')) {
            return false;
        }

        if (!validateStep05()) {
            endInquirySubmit(true);
            return false;
        }

        let success = false;
        try {
            // AceCounter: 마지막 submit 직전(이름/연락처 validation 통과 후) 가상 페이지 수집
            try { AM_PL('/FormSubmit'); } catch (e) {}
            // 데이터 저장 (IP 제한 포함)
            success = await saveInquiry();
        } catch (e) {
            success = false;
        }

        if (!success) {
            endInquirySubmit(true);
            return false;
        }

        // 성공 시 로딩만 닫고 버튼은 잠금 유지(재클릭 불가)
        endInquirySubmit(false);
        showCompletionModal();
        return true;
    }

    let isValid = true;
    
    // 현재 단계별 validation 체크
    switch(currentStep) {
        case 1:
            // STEP 01은 버튼만 있으므로 validation 불필요
            isValid = true;
            break;
        case 2:
            isValid = validateStep02();
            break;
        case 3:
            isValid = validateStep03();
            break;
        case 4:
            isValid = validateStep04();
            break;
    }
    
    // Validation 실패 시 다음 단계로 이동하지 않음
    if (!isValid) {
        return false;
    }
    
    // Validation 통과 시 다음 단계로 이동
    const currentSection = document.querySelector(`.step0${currentStep}-wrap, .step0${currentStep}-inner`);
    if (currentSection) {
        currentSection.classList.remove('active');
    }
    
    // 진행 표시 업데이트
    const progressItems = document.querySelectorAll('.progress li');
    if (progressItems[currentStep - 1]) {
        progressItems[currentStep - 1].classList.remove('act_research');
    }
    
    currentStep++;
    
    if (currentStep <= totalSteps) {
        const nextSection = document.querySelector(`.step0${currentStep}-wrap, .step0${currentStep}-inner`);
        if (nextSection) {
            nextSection.classList.add('active');
        }
        
        if (progressItems[currentStep - 1]) {
            progressItems[currentStep - 1].classList.add('act_research');
        }
    }
    
    return true;
}

// Apps Script 웹앱 URL (직접 호출)
const APPS_SCRIPT_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbw6eG32DIJ_yjjhNJTh9UQDP8nk1cF2QFrZZulq6WDLS9doMO9dfR6uB7IryhZwBZ9Y/exec';
if (typeof console !== 'undefined' && console.log) {
    console.log('[카플랫폼] script.js 로드됨, Apps Script 연동 URL:', APPS_SCRIPT_WEB_APP_URL ? '설정됨' : '미설정');
}

async function sendInquiryToAppsScript(formData) {
    if (!APPS_SCRIPT_WEB_APP_URL) return;
    console.log('[카플랫폼] Apps Script로 문의 데이터 전송 시도');

    const params = new URLSearchParams();
    Object.entries(formData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        params.append(key, String(value));
    });

    // Apps Script는 CORS 응답이 없으므로 no-cors + form 방식으로 전송
    await fetch(APPS_SCRIPT_WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: params,
    });
    console.log('[카플랫폼] Apps Script 전송 요청 완료 (no-cors)');
}

// IP 주소 가져오기 (Cloudflare의 CF-Connecting-IP 헤더 사용)
async function getClientIP() {
    try {
        // 백엔드에서 IP를 가져오는 엔드포인트 호출
        const response = await fetch('/api/get-ip', {
            method: 'GET',
        });
        if (response.ok) {
            const data = await response.json();
            return data.ip || 'unknown';
        }
    } catch (error) {
        console.warn('IP 가져오기 실패:', error);
    }
    return 'unknown';
}

// 문의 데이터 저장
async function saveInquiry() {
    // IP 기반 제한 체크
    const clientIP = await getClientIP();
    
    // IP 제한 체크
    try {
        const limitCheck = await fetch('/api/inquiries/check-limit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ip: clientIP }),
        });
        
        if (limitCheck.ok) {
            const limitResult = await limitCheck.json();
            if (limitResult.blocked || limitResult.error === 'IP_BLOCKED') {
                showAlertModal(limitResult.message || '문의 접수가 제한된 연결입니다.');
                return false;
            }
            if (!limitResult.allowed) {
                showAlertModal('문의가 이미 접수되었습니다.\n24시간 후 다시 시도해주세요.');
                return false;
            }
        }
    } catch (error) {
        console.error('제한 체크 오류:', error);
        // 제한 체크 실패 시에도 진행 (서버에서 다시 체크)
    }
    
    // 입력값 sanitization
    const userName = sanitizeInput(document.getElementById('user_name').value.trim());
    const carName = sanitizeInput(document.getElementById('user_car').value.trim());
    
    if (userName === null || carName === null) {
        showAlertModal('입력하신 내용에 허용되지 않은 문자가 포함되어 있습니다.');
        return false;
    }
    
    const phoneDigits = document.getElementById('user_phone').value.replace(/[^0-9]/g, '');

    if (typeof isInvalidName === 'function' && isInvalidName(userName)) {
        showAlertModal('성함은 2글자 이상 정확히 입력해주세요.\n(자음/모음만·연속숫자 불가)');
        return false;
    }
    if (typeof hasBannedWord === 'function' && hasBannedWord(userName)) {
        showAlertModal('성함에 부적절한 단어가 포함되어 있습니다.');
        return false;
    }
    if (typeof isInvalidCarNameText === 'function' && isInvalidCarNameText(carName)) {
        showAlertModal('차종을 정확히 입력해주세요.\n(자음/모음만·숫자만·연속숫자 불가)');
        return false;
    }
    if (typeof hasBannedWord === 'function' && hasBannedWord(carName)) {
        showAlertModal('차종에 부적절한 단어가 포함되어 있습니다.');
        return false;
    }
    if (!/^01[016789][0-9]{8}$/.test(phoneDigits)) {
        showAlertModal('올바른 연락처를 입력해주세요.\n(휴대폰 번호 11자리: 010, 011, 016~019)');
        return false;
    }
    if (typeof isInvalidPhonePattern === 'function' && isInvalidPhonePattern(phoneDigits)) {
        showAlertModal('연락처에 동일·연속 숫자만 있는 번호는 사용할 수 없습니다.');
        return false;
    }

    const formData = {
        name: userName,
        phone: phoneDigits,
        affiliation: document.querySelector('input[name="wr_7"]:checked')?.value || null,
        vehicle_type: document.querySelector('input[name="wr_3"]:checked')?.value || null,
        car_name: carName || null,
        ip: clientIP,
        inflow: window.CpInflow && typeof window.CpInflow.payload === 'function'
            ? window.CpInflow.payload()
            : {}
    };

    try {
        const response = await fetch('/api/inquiries', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (errorData.error === 'IP_BLOCKED') {
                showAlertModal(errorData.message || '문의 접수가 제한된 연결입니다.');
                return false;
            }
            if (errorData.error === 'RATE_LIMIT_EXCEEDED') {
                showAlertModal(errorData.message || '문의가 이미 접수되었습니다.\n24시간 후 다시 시도해주세요.');
                return false;
            }
            if (response.status === 400 && errorData.error) {
                showAlertModal(errorData.error);
                return false;
            }
            throw new Error('데이터 저장에 실패했습니다.');
        }
        
        const result = await response.json();
        if (result.success) {
            console.log('문의가 성공적으로 저장되었습니다.');
            if (!result.silenced) {
                try {
                    await sendInquiryToAppsScript(formData);
                } catch (error) {
                    console.warn('Apps Script 전송 오류:', error);
                }
            }
            return true;
        }

        showAlertModal(result.error || result.message || '문의 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        return false;
    } catch (error) {
        console.error('Error saving inquiry:', error);
        showAlertModal('문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        return false;
    }
}

// 개인정보처리방침 모달
function closePrivacyModal() {
    document.getElementById('privacyModal').classList.add('hidden');
}

// Alert 모달
function showAlertModal(message) {
    const modal = document.getElementById('alertModal');
    const messageElement = document.getElementById('alertMessage');
    if (messageElement) {
        messageElement.textContent = message;
    }
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeAlertModal() {
    const modal = document.getElementById('alertModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// 완료 모달 표시
let redirectTimer = null;
let countdownSeconds = 5;

function showCompletionModal() {
    const modal = document.getElementById('completionModal');
    const countdownElement = document.getElementById('completionCountdown');
    
    if (!modal) return;
    
    // 문의 전환: 상담 완료 시점에만 전환 이벤트 전송
    if (typeof gtag === 'function') {
        gtag('event', 'conversion', {
            'send_to': 'AW-729683917/zo3DCL6ooZMbEM2v-NsC',
            'value': 1.0,
            'currency': 'KRW'
        });
        console.log('[카플랫폼] Google 전환 이벤트 전송됨 (AW-729683917/zo3DCL6ooZMbEM2v-NsC)');
    } else {
        console.warn('[카플랫폼] gtag 미로드 - 전환 이벤트 미전송');
    }

    // TikTok 전환: CompleteRegistration (문의 완료)
    if (typeof window.ttq !== 'undefined' && typeof window.ttq.track === 'function') {
        window.ttq.track('CompleteRegistration', {
            contents: [
                {
                    content_id: 'carplatform-inquiry',
                    content_type: 'product',
                    content_name: '카플랫폼 최저가 견적 문의'
                }
            ],
            value: 1,
            currency: 'KRW'
        });
        console.log('[카플랫폼] TikTok CompleteRegistration 전송됨');
    } else {
        console.warn('[카플랫폼] TikTok ttq 미로드 - CompleteRegistration 미전송');
    }

    // NAVER WCS 전환: 신청완료(lead)
    if (typeof window.wcs !== 'undefined' && window.wcs) {
        if (!window.wcs_add) window.wcs_add = {};
        window.wcs_add['wa'] = 's_511b45735820';
        var _naverConv = { type: 'lead' };
        window.wcs.trans(_naverConv);
        console.log('[카플랫폼] NAVER WCS lead 전환 전송됨');
    } else {
        console.warn('[카플랫폼] NAVER wcs 미로드 - lead 전환 미전송');
    }
    
    // 모달 표시
    modal.classList.remove('hidden');
    
    // 카운트다운 시작
    countdownSeconds = 5;
    updateCountdown(countdownElement);
    
    redirectTimer = setInterval(() => {
        countdownSeconds--;
        updateCountdown(countdownElement);
        
        if (countdownSeconds <= 0) {
            clearInterval(redirectTimer);
            closeCompletionStay();
        }
    }, 1000);
}

function updateCountdown(element) {
    if (element && countdownSeconds > 0) {
        element.textContent = `${countdownSeconds}초 후 안내가 닫힙니다.`;
    } else if (element && countdownSeconds <= 0) {
        element.textContent = '감사합니다.';
    }
}

// 추가 문의 폼(ver2)으로 보내지 않음 — 이중 문의·채널 혼동 방지
function closeCompletionStay() {
    if (redirectTimer) {
        clearInterval(redirectTimer);
        redirectTimer = null;
    }

    const modal = document.getElementById('completionModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// 하위 호환: 기존 버튼 핸들러가 redirectToMainSite를 호출해도 동일 동작
function redirectToMainSite() {
    closeCompletionStay();
}
