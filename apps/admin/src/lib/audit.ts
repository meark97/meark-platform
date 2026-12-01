const ACTION_LABEL: Record<string, string> = {
  "block.import": "导入积木",
  "block.status": "调整积木状态",
  "media.delete": "删除媒体",
  "media.upload": "上传媒体",
  "post.create": "新建文章",
  "post.delete": "删除文章",
  "post.update": "更新文章",
  "profile.replace": "保存资料",
  "settings.update": "保存设置",
};

export function auditActionLabel(action: string): string {
  return ACTION_LABEL[action] ?? action;
}

export const AUDIT_ACTIONS = Object.entries(ACTION_LABEL).map(([value, label]) => ({
  value,
  label,
}));
