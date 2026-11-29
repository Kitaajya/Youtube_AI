-- 私信发送 Word 附件（doc/docx）
-- 旧库的 msg_type CHECK 约束不含 word，直接发送会报 ck_pm_msg_type violated，
-- 因此先删后建；新约束保留原有全部类型，只追加 word。
ALTER TABLE private_message DROP CHECK ck_pm_msg_type;
ALTER TABLE private_message ADD CONSTRAINT ck_pm_msg_type
  CHECK (msg_type IN ('text', 'image', 'video', 'emoji', 'voice', 'birthday', 'word'));
