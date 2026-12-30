import { chapter1Theory, chapter1Questions } from './chapter1.js';
import { chapter2Theory, chapter2Questions } from './chapter2.js';
import { chapter3Theory, chapter3Questions } from './chapter3.js';
import { chapter4Theory, chapter4Questions } from './chapter4.js';
import { chapter5Theory, chapter5Questions } from './chapter5.js';
import { chapter6Theory, chapter6Questions } from './chapter6.js';
import { chapter7Theory, chapter7Questions } from './chapter7.js';

export const CHAPTERS = [
  {
    id: 1,
    shortLabel: 'Chương 1',
    title: 'Nhập môn Chủ nghĩa xã hội khoa học',
    subtitle: 'Sự ra đời, các giai đoạn phát triển, đối tượng & phương pháp nghiên cứu',
    hasData: true,
    theory: chapter1Theory,
    questions: chapter1Questions,
  },
  {
    id: 2,
    shortLabel: 'Chương 2',
    title: 'Sứ mệnh lịch sử của giai cấp công nhân',
    subtitle: 'Quan điểm Mác - Lênin, điều kiện thực hiện & GCCN Việt Nam hiện nay',
    hasData: true,
    theory: chapter2Theory,
    questions: chapter2Questions,
  },
  {
    id: 3,
    shortLabel: 'Chương 3',
    title: 'Chủ nghĩa xã hội và thời kỳ quá độ lên CNXH',
    subtitle: 'Đặc trưng bản chất CNXH & con đường quá độ bỏ qua chế độ TBCN ở Việt Nam',
    hasData: true,
    theory: chapter3Theory,
    questions: chapter3Questions,
  },
  {
    id: 4,
    shortLabel: 'Chương 4',
    title: 'Dân chủ XHCN và Nhà nước XHCN',
    subtitle: 'Bản chất dân chủ XHCN & xây dựng Nhà nước pháp quyền XHCN Việt Nam',
    hasData: true,
    theory: chapter4Theory,
    questions: chapter4Questions,
  },
  {
    id: 5,
    shortLabel: 'Chương 5',
    title: 'Cơ cấu xã hội - giai cấp và liên minh giai cấp, tầng lớp',
    subtitle: 'Biến đổi cơ cấu giai cấp & liên minh Công - Nông - Trí thức trong thời kỳ quá độ',
    hasData: true,
    theory: chapter5Theory,
    questions: chapter5Questions,
  },
  {
    id: 6,
    shortLabel: 'Chương 6',
    title: 'Vấn đề dân tộc và tôn giáo trong thời kỳ quá độ lên CNXH',
    subtitle: 'Cương lĩnh dân tộc của Lênin, bản chất tôn giáo & chính sách ở Việt Nam',
    hasData: true,
    theory: chapter6Theory,
    questions: chapter6Questions,
  },
  {
    id: 7,
    shortLabel: 'Chương 7',
    title: 'Vấn đề gia đình trong thời kỳ quá độ lên CNXH',
    subtitle: 'Vị trí, chức năng cơ bản của gia đình & xây dựng gia đình Việt Nam hiện nay',
    hasData: true,
    theory: chapter7Theory,
    questions: chapter7Questions,
  },
];

export const ALL_QUESTIONS = CHAPTERS.flatMap((chapter) => chapter.questions);

export const QUESTION_BY_ID = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export function getChapterById(id) {
  return CHAPTERS.find((c) => c.id === Number(id));
}
