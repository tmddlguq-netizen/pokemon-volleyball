# 효과음 파일 설명

이 폴더에 효과음 파일을 넣어주세요!

## 필요한 파일:

1. `hit1.mp3` - 효과음 1
2. `hit2.mp3` - 효과음 2
3. `hit3.mp3` - 효과음 3
4. `hit4.mp3` - 효과음 4
5. `hit5.mp3` - 효과음 5

## 설치 방법:

1. Google Drive에서 효과음 파일들을 다운로드
2. 파일 이름을 `hit1.mp3`, `hit2.mp3`, ... `hit5.mp3`로 변경
3. 이 폴더(`sounds/`)에 복사

또는:

1. 같은 효과음을 5개 모두 사용하려면, 다운받은 파일을 복사해서
2. 각각 `hit1.mp3`, `hit2.mp3`, ... `hit5.mp3`로 이름 변경

## 효과음이 없으면?

- 파일이 없어도 게임은 정상 작동합니다
- 콘솔에 에러 메시지만 표시됩니다
- 기존 효과음(삐 소리)이 들리지 않습니다

## 더 많은 효과음 추가:

`index.html` 파일에서 다음 부분을 수정:

```javascript
const hitSounds = [
    new Audio('./sounds/hit1.mp3'),
    new Audio('./sounds/hit2.mp3'),
    new Audio('./sounds/hit3.mp3'),
    new Audio('./sounds/hit4.mp3'),
    new Audio('./sounds/hit5.mp3'),
    new Audio('./sounds/hit6.mp3'),  // 추가!
    new Audio('./sounds/hit7.mp3')   // 추가!
];
```
