-- 健康指标OCR管理系统 - 数据库设计
-- 基于ER图（第1版）

-- 1. 用户表 (users)
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    openid VARCHAR(100) UNIQUE NOT NULL COMMENT '微信OpenID',
    unionid VARCHAR(100) COMMENT '微信UnionID',
    nickname VARCHAR(100) COMMENT '微信昵称',
    avatar_url VARCHAR(500) COMMENT '头像URL',
    phone VARCHAR(20) COMMENT '手机号（可选）',
    member_type ENUM('free', 'monthly', 'yearly') DEFAULT 'free' COMMENT '会员类型',
    member_expire_time TIMESTAMP NULL COMMENT '会员过期时间',
    status TINYINT DEFAULT 1 COMMENT '状态：1正常 0禁用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL COMMENT '最后登录时间',
    INDEX idx_openid (openid),
    INDEX idx_member (member_type, member_expire_time)
) COMMENT='用户表';

-- 2. 检查报告表 (reports)
CREATE TABLE reports (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    report_name VARCHAR(200) COMMENT '报告名称',
    report_date DATE COMMENT '报告日期',
    hospital_name VARCHAR(200) COMMENT '医院名称',
    department VARCHAR(100) COMMENT '科室',
    doctor_name VARCHAR(100) COMMENT '医生姓名',
    image_urls JSON COMMENT '图片URL列表',
    ocr_status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending' COMMENT 'OCR状态',
    ocr_result JSON COMMENT 'OCR识别结果',
    total_items INT DEFAULT 0 COMMENT '总指标数',
    abnormal_items INT DEFAULT 0 COMMENT '异常指标数',
    remark TEXT COMMENT '备注',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_user_date (user_id, report_date),
    INDEX idx_ocr_status (ocr_status)
) COMMENT='检查报告表';

-- 3. 指标数据表 (indicators)
CREATE TABLE indicators (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    report_id BIGINT NOT NULL COMMENT '报告ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    indicator_code VARCHAR(50) COMMENT '指标编码',
    indicator_name VARCHAR(100) NOT NULL COMMENT '指标名称',
    indicator_value VARCHAR(50) COMMENT '指标值',
    unit VARCHAR(50) COMMENT '单位',
    reference_range VARCHAR(100) COMMENT '参考范围',
    status ENUM('normal', 'abnormal_high', 'abnormal_low') COMMENT '状态：正常/偏高/偏低',
    is_manual TINYINT DEFAULT 0 COMMENT '是否手动修正：0否 1是',
    original_value VARCHAR(50) COMMENT '原始OCR识别值',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_user_indicator (user_id, indicator_code),
    INDEX idx_report (report_id),
    INDEX idx_date (created_at)
) COMMENT='指标数据表';

-- 4. 指标字典表 (indicator_dict)
CREATE TABLE indicator_dict (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    indicator_code VARCHAR(50) UNIQUE NOT NULL COMMENT '指标编码',
    indicator_name VARCHAR(100) NOT NULL COMMENT '指标名称',
    category VARCHAR(50) COMMENT '分类：血常规/尿常规/生化等',
    unit VARCHAR(50) COMMENT '默认单位',
    reference_min DECIMAL(10,4) COMMENT '参考范围下限',
    reference_max DECIMAL(10,4) COMMENT '参考范围上限',
    reference_range VARCHAR(100) COMMENT '参考范围文本（如 4.0-10.0）',
    synonyms JSON COMMENT '同义关键词列表，适配不同医院命名差异',
    description TEXT COMMENT '指标说明',
    sort_order INT DEFAULT 0 COMMENT '排序',
    is_active TINYINT DEFAULT 1 COMMENT '是否启用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_code (indicator_code)
) COMMENT='指标字典表';

-- 5. 会员套餐表 (membership_plans)
CREATE TABLE membership_plans (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    plan_name VARCHAR(100) NOT NULL COMMENT '套餐名称',
    plan_type ENUM('monthly', 'yearly') NOT NULL COMMENT '套餐类型',
    price DECIMAL(10,2) NOT NULL COMMENT '价格（元）',
    original_price DECIMAL(10,2) COMMENT '原价',
    duration_days INT NOT NULL COMMENT '有效期天数',
    features JSON COMMENT '包含功能列表',
    description TEXT COMMENT '套餐描述',
    sort_order INT DEFAULT 0 COMMENT '排序',
    is_active TINYINT DEFAULT 1 COMMENT '是否上架',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_type (plan_type, is_active)
) COMMENT='会员套餐表';

-- 6. 订单表 (orders)
CREATE TABLE orders (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    order_no VARCHAR(50) UNIQUE NOT NULL COMMENT '订单编号',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    plan_id BIGINT COMMENT '套餐ID',
    order_type ENUM('membership', 'other') DEFAULT 'membership' COMMENT '订单类型',
    amount DECIMAL(10,2) NOT NULL COMMENT '订单金额',
    pay_amount DECIMAL(10,2) COMMENT '实付金额',
    status ENUM('pending', 'paid', 'cancelled', 'refunded') DEFAULT 'pending' COMMENT '订单状态',
    pay_time TIMESTAMP NULL COMMENT '支付时间',
    pay_method VARCHAR(50) COMMENT '支付方式：wechat',
    transaction_id VARCHAR(100) COMMENT '微信交易号',
    expire_time TIMESTAMP NULL COMMENT '订单过期时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (plan_id) REFERENCES membership_plans(id),
    INDEX idx_order_no (order_no),
    INDEX idx_user_status (user_id, status),
    INDEX idx_created (created_at)
) COMMENT='订单表';

-- 7. 公告表 (announcements)
CREATE TABLE announcements (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL COMMENT '公告标题',
    content TEXT NOT NULL COMMENT '公告内容',
    type ENUM('system', 'activity', 'update') DEFAULT 'system' COMMENT '公告类型',
    is_top TINYINT DEFAULT 0 COMMENT '是否置顶',
    start_time TIMESTAMP NULL COMMENT '开始时间',
    end_time TIMESTAMP NULL COMMENT '结束时间',
    view_count INT DEFAULT 0 COMMENT '浏览次数',
    created_by BIGINT COMMENT '创建人ID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_time (start_time, end_time),
    INDEX idx_top (is_top, created_at)
) COMMENT='公告表';

-- 8. 轮播图表 (banners)
CREATE TABLE banners (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) COMMENT '标题',
    image_url VARCHAR(500) NOT NULL COMMENT '图片URL',
    link_url VARCHAR(500) COMMENT '链接URL',
    type ENUM('home', 'member', 'other') DEFAULT 'home' COMMENT '展示位置',
    sort_order INT DEFAULT 0 COMMENT '排序',
    is_active TINYINT DEFAULT 1 COMMENT '是否启用',
    start_time TIMESTAMP NULL,
    end_time TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_type (type, is_active, sort_order)
) COMMENT='轮播图表';

-- 9. 系统配置表 (system_configs)
CREATE TABLE system_configs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) UNIQUE NOT NULL COMMENT '配置键',
    config_value TEXT COMMENT '配置值',
    description VARCHAR(200) COMMENT '配置说明',
    updated_by BIGINT COMMENT '更新人ID',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT='系统配置表';

-- 10. 管理员表 (admins)
CREATE TABLE admins (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码',
    nickname VARCHAR(100) COMMENT '昵称',
    email VARCHAR(100) COMMENT '邮箱',
    phone VARCHAR(20) COMMENT '手机号',
    role ENUM('super', 'admin', 'operator') DEFAULT 'operator' COMMENT '角色',
    status TINYINT DEFAULT 1 COMMENT '状态',
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username)
) COMMENT='管理员表';

-- 11. 操作日志表 (operation_logs)
CREATE TABLE operation_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_type ENUM('user', 'admin') NOT NULL COMMENT '用户类型',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    action VARCHAR(100) NOT NULL COMMENT '操作类型',
    target_type VARCHAR(50) COMMENT '操作对象类型',
    target_id BIGINT COMMENT '操作对象ID',
    detail JSON COMMENT '操作详情',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    user_agent TEXT COMMENT 'User-Agent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user (user_type, user_id),
    INDEX idx_action (action),
    INDEX idx_created (created_at)
) COMMENT='操作日志表';

-- 初始化数据

-- 插入默认指标字典
INSERT INTO indicator_dict (indicator_code, indicator_name, category, unit, reference_min, reference_max, reference_range, synonyms, description) VALUES
('WBC', '白细胞计数', '血常规', '10^9/L', 4.0, 10.0, '4.0-10.0', '["白细胞","WBC","白细胞数","白细胞计数","White Blood Cell"]', '白细胞总数'),
('RBC', '红细胞计数', '血常规', '10^12/L', 3.5, 5.5, '3.5-5.5', '["红细胞","RBC","红细胞数","红细胞计数","Red Blood Cell"]', '红细胞总数'),
('HGB', '血红蛋白', '血常规', 'g/L', 110, 160, '110-160', '["血红蛋白","HGB","Hb","血红蛋白浓度","HB","Hemoglobin"]', '血红蛋白浓度'),
('HCT', '红细胞压积', '血常规', '%', 35.0, 50.0, '35-50', '["红细胞压积","HCT","红细胞比容","血细胞比容","Hematocrit"]', '红细胞压积比'),
('MCV', '平均红细胞体积', '血常规', 'fL', 80.0, 100.0, '80-100', '["平均红细胞体积","MCV","平均红细胞容积","Mean Corpuscular Volume"]', '平均红细胞体积'),
('PLT', '血小板计数', '血常规', '10^9/L', 100, 300, '100-300', '["血小板","PLT","血小板计数","血小板数","Platelet"]', '血小板总数'),
('NEUT', '中性粒细胞', '血常规', '%', 50.0, 70.0, '50-70', '["中性粒细胞","NEUT","中性粒细胞百分比","嗜中性粒细胞","Neutrophil"]', '中性粒细胞百分比'),
('LYMPH', '淋巴细胞', '血常规', '%', 20.0, 40.0, '20-40', '["淋巴细胞","LYMPH","淋巴细胞百分比","Lymphocyte"]', '淋巴细胞百分比'),
('GLU', '血糖', '生化', 'mmol/L', 3.9, 6.1, '3.9-6.1', '["血糖","GLU","空腹血糖","葡萄糖","Glucose","FPG","FBG"]', '空腹血糖'),
('TC', '总胆固醇', '生化', 'mmol/L', 3.0, 5.7, '3.0-5.7', '["总胆固醇","TC","胆固醇","Total Cholesterol","CHOL","CHO"]', '总胆固醇'),
('TG', '甘油三酯', '生化', 'mmol/L', 0.4, 1.7, '0.4-1.7', '["甘油三酯","TG","三酰甘油","Triglyceride"]', '甘油三酯'),
('HDL', '高密度脂蛋白', '生化', 'mmol/L', 1.0, 1.6, '1.0-1.6', '["高密度脂蛋白","HDL","HDL-C","高密度脂蛋白胆固醇","HDL Cholesterol"]', '高密度脂蛋白胆固醇'),
('LDL', '低密度脂蛋白', '生化', 'mmol/L', 0.0, 3.4, '0-3.4', '["低密度脂蛋白","LDL","LDL-C","低密度脂蛋白胆固醇","LDL Cholesterol"]', '低密度脂蛋白胆固醇'),
('ALT', '谷丙转氨酶', '生化', 'U/L', 0, 40, '0-40', '["谷丙转氨酶","ALT","丙氨酸氨基转移酶","GPT","Alanine Aminotransferase"]', '肝功能指标'),
('AST', '谷草转氨酶', '生化', 'U/L', 0, 40, '0-40', '["谷草转氨酶","AST","天冬氨酸氨基转移酶","GOT","Aspartate Aminotransferase"]', '肝功能指标'),
('GGT', 'γ-谷氨酰转肽酶', '生化', 'U/L', 0, 50, '0-50', '["谷氨酰转肽酶","GGT","γ-GT","γ-谷氨酰转肽酶","Gamma-GT"]', '肝功能指标'),
('ALP', '碱性磷酸酶', '生化', 'U/L', 40, 150, '40-150', '["碱性磷酸酶","ALP","AKP","Alkaline Phosphatase"]', '肝胆指标'),
('TBIL', '总胆红素', '生化', 'μmol/L', 3.4, 20.5, '3.4-20.5', '["总胆红素","TBIL","胆红素","Total Bilirubin"]', '黄疸相关指标'),
('CREA', '肌酐', '生化', 'μmol/L', 44, 133, '44-133', '["肌酐","CREA","Cr","血肌酐","Creatinine"]', '肾功能指标'),
('BUN', '尿素氮', '生化', 'mmol/L', 2.6, 7.5, '2.6-7.5', '["尿素氮","BUN","尿素","UREA","Blood Urea Nitrogen"]', '肾功能指标'),
('UA', '尿酸', '生化', 'μmol/L', 208, 428, '208-428', '["尿酸","UA","Uric Acid"]', '尿酸'),
('TP', '总蛋白', '生化', 'g/L', 60, 80, '60-80', '["总蛋白","TP","Total Protein"]', '总蛋白'),
('ALB', '白蛋白', '生化', 'g/L', 35, 55, '35-55', '["白蛋白","ALB","Albumin"]', '白蛋白'),
('HbA1c', '糖化血红蛋白', '生化', '%', 4.0, 6.0, '4.0-6.0', '["糖化血红蛋白","HbA1c","糖化","GHb","Glycated Hemoglobin"]', '糖尿病长期监控指标'),
('TSH', '促甲状腺激素', '甲功', 'mIU/L', 0.27, 4.2, '0.27-4.2', '["促甲状腺激素","TSH","Thyroid Stimulating Hormone"]', '甲状腺功能'),
('FT3', '游离三碘甲状腺原氨酸', '甲功', 'pmol/L', 3.1, 6.8, '3.1-6.8', '["游离T3","FT3","Free T3"]', '甲状腺功能'),
('FT4', '游离甲状腺素', '甲功', 'pmol/L', 12.0, 22.0, '12.0-22.0', '["游离T4","FT4","Free T4"]', '甲状腺功能');

-- 插入默认会员套餐
INSERT INTO membership_plans (plan_name, plan_type, price, original_price, duration_days, features, description) VALUES
('月度会员', 'monthly', 9.90, 19.90, 30, '["unlimited_ocr", "data_export", "chart_analysis"]', '享受无限次OCR识别、数据导出、图表分析等功能'),
('年度会员', 'yearly', 99.00, 199.00, 365, '["unlimited_ocr", "data_export", "chart_analysis", "priority_support"]', '享受月度会员所有功能， plus 优先客服支持，更划算');

-- 插入默认管理员
INSERT INTO admins (username, password, nickname, role) VALUES
('admin', '$2y$10$YourHashedPasswordHere', '超级管理员', 'super');

-- 插入默认系统配置
INSERT INTO system_configs (config_key, config_value, description) VALUES
('ocr_max_image_size', '5242880', 'OCR最大图片大小（字节，默认5MB）'),
('ocr_allowed_formats', '["jpg","jpeg","png"]', 'OCR允许的图片格式'),
('ocr_max_batch_count', '10', 'OCR批量上传最大数量'),
('member_monthly_price', '9.90', '月度会员价格'),
('member_yearly_price', '99.00', '年度会员价格');
