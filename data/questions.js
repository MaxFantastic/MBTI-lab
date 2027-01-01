(function (root) {
  'use strict';

  const QUESTIONS = [
    // Round 1 (EI-E, SN-S, TF-T, JP-J)
    { id: 1,  axis: 'EI', pole: 'E', text: '在陌生的聚会或活动里，我通常愿意主动找人打开话匣子。' },
    { id: 2,  axis: 'SN', pole: 'S', text: '了解一件新事物时，我更在意具体怎么用，而不是它背后的抽象原理。' },
    { id: 3,  axis: 'TF', pole: 'T', text: '做重要决定时，我更习惯把逻辑利弊摆在首位，而不是个人感受。' },
    { id: 4,  axis: 'JP', pole: 'J', text: '出发旅行或推进项目前，我喜欢提前把大致行程和关键节点定下来。' },

    // Round 2 (EI-I, SN-N, TF-F, JP-P)
    { id: 5,  axis: 'EI', pole: 'I', text: '连续社交几个小时后，我需要独自安静待一会儿才能恢复精力。' },
    { id: 6,  axis: 'SN', pole: 'N', text: '聊到未来可能性、隐喻或脑洞时，我往往比聊日常琐事更有兴致。' },
    { id: 7,  axis: 'TF', pole: 'F', text: '评价一个选择是否合适时，我会认真考虑它对相关人情绪的影响。' },
    { id: 8,  axis: 'JP', pole: 'P', text: '计划被打乱时，我通常不会太焦虑，反而享受随机应变的自由感。' },

    // Round 3 (EI-E, SN-S, TF-T, JP-J)
    { id: 9,  axis: 'EI', pole: 'E', text: '遇到难题时，我更喜欢边和别人讨论边理清思路。' },
    { id: 10, axis: 'SN', pole: 'S', text: '我更容易记住具体的画面、数据或细节，而不是模糊的整体印象。' },
    { id: 11, axis: 'TF', pole: 'T', text: '朋友倾诉烦恼时，我的第一反应往往是帮对方分析问题和找解法。' },
    { id: 12, axis: 'JP', pole: 'J', text: '比起留着很多选项慢慢挑，我更喜欢早点拍板，好安心往下推进。' },

    // Round 4 (EI-I, SN-N, TF-F, JP-P)
    { id: 13, axis: 'EI', pole: 'I', text: '相比于认识一大群新朋友，我更享受和一两个知己深聊。' },
    { id: 14, axis: 'SN', pole: 'N', text: '我经常会下意识去寻找不同事物之间的隐藏联系或规律。' },
    { id: 15, axis: 'TF', pole: 'F', text: '在团队出现分歧时，维护彼此的信任与和睦对我很重要。' },
    { id: 16, axis: 'JP', pole: 'P', text: '我的工作或学习节奏比较弹性，常在状态最好的时候爆发推进。' },

    // Round 5 (EI-E, SN-S, TF-T, JP-J)
    { id: 17, axis: 'EI', pole: 'E', text: '在小组或会议中，有想法时我通常会很快表达出来，不太会反复憋着。' },
    { id: 18, axis: 'SN', pole: 'S', text: '处理任务时，我更信任经过验证的方法，而不是贸然尝试全新套路。' },
    { id: 19, axis: 'TF', pole: 'T', text: '哪怕观点不太好听，我认为直接、客观地指出问题更有帮助。' },
    { id: 20, axis: 'JP', pole: 'J', text: '看着待办清单一条条被划掉，会给我很强的踏实感和满足感。' },

    // Round 6 (EI-I, SN-N, TF-F, JP-P)
    { id: 21, axis: 'EI', pole: 'I', text: '发消息或发言之前，我习惯先在心里把措辞打磨一遍。' },
    { id: 22, axis: 'SN', pole: 'N', text: '比起眼前的现实细节，我更容易被“几年后可能会怎样”吸引。' },
    { id: 23, axis: 'TF', pole: 'F', text: '看电影或听故事时，我很容易被角色的处境和情绪打动。' },
    { id: 24, axis: 'JP', pole: 'P', text: '只要大方向没错，我很愿意把细节留到真正开始做的那一刻再决定。' },

    // Round 7 (EI-E, SN-S, TF-T, JP-J)
    { id: 25, axis: 'EI', pole: 'E', text: '周围热热闹闹、节奏明快的环境，反而容易让我进入好状态。' },
    { id: 26, axis: 'SN', pole: 'S', text: '我更擅长把注意力放在当下正在发生的事情上，而不是发散遐想。' },
    { id: 27, axis: 'TF', pole: 'T', text: '当规则和人情发生冲突时，我通常倾向于按统一标准来处理。' },
    { id: 28, axis: 'JP', pole: 'J', text: '我很不喜欢把事情拖到截止日期前最后一刻才匆忙收尾。' }
  ];

  const SCALE_OPTIONS = [
    { value: 3,  label: '非常同意', shortLabel: '非常同意', side: 'agree' },
    { value: 2,  label: '比较同意', shortLabel: '同意',     side: 'agree' },
    { value: 1,  label: '略微同意', shortLabel: '略同意',   side: 'agree' },
    { value: 0,  label: '中立',     shortLabel: '中立',     side: 'neutral' },
    { value: -1, label: '略微不同意', shortLabel: '略反对', side: 'disagree' },
    { value: -2, label: '比较不同意', shortLabel: '不同意', side: 'disagree' },
    { value: -3, label: '非常不同意', shortLabel: '非常不同意', side: 'disagree' }
  ];

  const ns = (root.MBTI = root.MBTI || {});
  ns.QUESTIONS = QUESTIONS;
  ns.SCALE_OPTIONS = SCALE_OPTIONS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QUESTIONS, SCALE_OPTIONS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
