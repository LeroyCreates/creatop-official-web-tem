# Creatop 接口文档系统 - 完整 API 文档

**版本**: 4.6.0  
**作者**: Creatop  
**服务器地址**: http://api-test.s1.creatop.ai  
**BasePath**: /  
**API服务条款**: https://xxx.cn

---

## 目录

1. [授权模块](#1-授权模块)
2. [套餐模块](#2-套餐模块)
3. [资源库模块](#3-资源库模块)
4. [用户信息模块](#4-用户信息模块)
5. [工作台模块](#5-工作台模块)
6. [系统模块](#6-系统模块)

---

## 认证方式

本系统支持以下三种认证方式：

- **Blade-Auth**: JWT Token 认证（Header: `Blade-Auth`）
- **Authorization**: API Key 认证（Header: `Authorization`）
- **Tenant-Id**: 租户 ID 认证（Header: `Tenant-Id`）

---

# 1. 授权模块

## 1.1 第三方账号注册登录

### 1.1.1 使用 Google 登录

**接口地址**: `POST /auth/third/login/google/token`

**接口描述**: 传入 googleDTO

**请求头参数**:
- `Language` (必填, string): 语言设置

**请求体 (GoogleDTO)**:
```json
{
  "code": "string",
  "credential": "string",
  "accessToken": "string",  // 必填 - Google 登录Token
  "channelId": "string",
  "regClientType": "string"
}
```

**响应参数 (RAuthInfo)**:
```json
{
  "code": 0,           // 状态码
  "success": true,     // 是否成功
  "data": {
    "accessToken": "string",           // 令牌
    "tokenType": "string",             // 令牌类型
    "refreshToken": "string",          // 刷新令牌
    "userId": 0,                       // 用户ID
    "tenantId": "string",              // 租户ID
    "oauthId": "string",               // 第三方系统ID
    "avatar": "string",                // 头像
    "authority": "string",             // 角色名
    "userName": "string",              // 用户名
    "account": "string",               // 账号名
    "expiresIn": 0,                    // 过期时间
    "license": "string",               // 许可证
    "roleExpirationTime": "2025-01-01T00:00:00Z"  // 角色权限过期时间
  },
  "msg": "string"      // 返回消息
}
```

**响应状态码**:
- `200 OK`: 成功
- `400 Bad Request`: 请求错误
- `401 Unauthorized`: 未授权
- `500 Internal Server Error`: 服务器内部错误

---

### 1.1.2 刷新 Token

**接口地址**: `GET /auth/refreshToken`

**接口描述**: 刷新用户访问令牌

**请求头参数**:
- `Language` (必填, string): 语言设置

**响应参数**: 同 1.1.1（RAuthInfo）

**响应状态码**: 同 1.1.1

---

### 1.1.3 校验 Token 有效性

**接口地址**: `GET /auth/checkToken`

**接口描述**: 校验当前 token 是否有效

**响应参数 (RBoolean)**:
```json
{
  "code": 0,
  "success": true,
  "data": true,  // boolean - token是否有效
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 1.2 注册用户信息表

### 1.2.1 注册用户信息详情

**接口地址**: `GET /auth/user/detail`

**接口描述**: 传入 userId 获取用户详细信息

**请求参数**:
- `userId` (必填, integer): 用户ID

**响应参数 (RTUserRegister)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,                            // 主键
    "tenantId": "string",               // 租户ID
    "account": "string",                // 用户账号
    "nickName": "string",               // 用户昵称
    "userType": "string",               // 用户类型（0:系统用户,google:第三方登录）
    "email": "string",                  // 用户邮箱
    "phonenumber": "string",            // 手机号码
    "sex": "string",                    // 用户性别（0男 1女 2未知）
    "avatar": "string",                 // 头像地址
    "password": "string",               // 密码
    "loginIp": "string",                // 最后登录IP
    "language": "string",               // 语言
    "roleId": 0,                        // 用户当前套餐角色id
    "roleExpirationTime": "2025-01-01T00:00:00Z",  // 角色过期时间
    "lastLoginTime": "2025-01-01T00:00:00Z",       // 最后登录时间
    "channelId": "string",              // 渠道id
    "clientType": "string"              // 首次登录客户端类型
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

# 2. 套餐模块

## 2.1 业务表 系统套餐展示

### 2.1.1 套餐展示列表

**接口地址**: `POST /plan/product/page`

**接口描述**: 传入 tPlanProduct 与分页 Query

**请求参数**:
- `current` (可选, integer): 当前页
- `size` (可选, integer): 每页的数量
- `ascs` (可选, string): 升序字段
- `descs` (可选, string): 降序字段

**请求体 (TPlanProductVO)**:
```json
{
  "id": 0,
  "planRoleId": 0,          // 套餐角色ID(关联用户权益)
  "planName": "string",     // 套餐名称
  "planType": "string",     // 套餐类型(free/pro/team)
  "price": 0,               // 价格
  "discountPrice": 0,       // 折扣价格
  "planDuration": 0,        // 套餐期限(单位:天)
  "basicPrivileges": "string",    // 套餐基础权益描述
  "advancedPrivileges": "string", // 套餐高级权益描述
  "language": "string",     // 语言
  "sort": 0                 // 排序号
}
```

**响应参数 (RIPageTPlanProductVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      // TPlanProductVO 数组
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 2.1.2 套餐详情

**接口地址**: `GET /plan/product/detail`

**接口描述**: 参数 系统套餐 id

**请求参数**:
- `id` (必填, integer): 套餐ID

**响应参数 (RTPlanProduct)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,
    "planRoleId": 0,
    "planName": "string",
    "planType": "string",
    "price": 0,
    "discountPrice": 0,
    "planDuration": 0,
    "basicPrivileges": "string",
    "advancedPrivileges": "string",
    "language": "string",
    "sort": 0,
    "createBy": "string",
    "updateBy": "string"
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 2.2 业务表 消耗点的积分成本表

### 2.2.1 详情（按条件查询）

**接口地址**: `GET /plan/credits/cost/detail`

**接口描述**: 传入 tCreditsUnitCost

**请求参数** (所有参数均为可选):
- `costCode` (string): 消耗点编码
- `costName` (string): 消耗点名称
- `costType` (string): 消耗点用途类型(例如：ai-chat,ai-gen-image,ai-gen-video)
- `price` (number): 单价
- `costQuantity` (number): 消耗点的数量
- `costUnit` (string): 消耗点的单位(例如 按次收费、按字数收费等)
- `discountPrice` (number): 折扣价
- `firstPrice` (number): 首次单价
- `firstDiscountPrice` (number): 首次折扣价
- `paymentType` (string): 支付类型（套餐支付/组合支付）
- `associatedCostCode` (string): 特定支付类型时的关联消费编码
- `startTime` (datetime): 开始时间
- `endTime` (datetime): 结束时间
- `remark` (string): 备注
- `createBy` (string): 创建者
- `updateBy` (string): 更新者
- `id` (integer): 主键

**响应参数 (RTCreditsUnitCost)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,
    "costCode": "string",
    "costName": "string",
    "costType": "string",
    "price": 0,
    "costQuantity": 0,
    "costUnit": "string",
    "discountPrice": 0,
    "firstPrice": 0,
    "firstDiscountPrice": 0,
    "paymentType": "string",
    "associatedCostCode": "string",
    "startTime": "2025-01-01T00:00:00Z",
    "endTime": "2025-01-01T00:00:00Z"
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 2.2.2 根据 code 获取详情

**接口地址**: `GET /plan/credits/cost/detail-by-code`

**接口描述**: 参数 积分成本 code

**请求参数**:
- `code` (必填, string): 积分成本编码

**响应参数**: 同 2.2.1（RTCreditsUnitCost）

**响应状态码**: 同 1.1.1

---

## 2.3 业务表 用户积分账号余额表

### 2.3.1 当前用户积分账户详情

**接口地址**: `GET /plan/credits/account/detail`

**接口描述**: 获取当前登录用户的积分账户详情

**响应参数 (RTCreditsAccount)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,
    "accountType": "string",  // 账户类型
    "balance": 0              // 余额
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

# 3. 资源库模块

## 3.1 视频素材库

### 3.1.1 创建视频素材

**接口地址**: `POST /reslibrary/video/create`

**接口描述**: 传入包装对象，其中 videos 字段为视频列表，最多20个

**请求体 (TResVideoBatchCreate)**:
```json
{
  "videos": [  // 最多20个
    {
      "videoUrl": "string",              // 视频链接
      "videoTitle": "string",            // 视频标题
      "videoDescription": "string",      // 视频描述
      "authorName": "string",            // 作者名称
      "authorFollowers": 0,              // 作者粉丝数
      "duration": 0,                     // 视频时长(秒)
      "uploadDate": "2025-01-01T00:00:00Z",  // 上传日期
      "viewCount": 0,                    // 观看数
      "likeCount": 0,                    // 点赞数
      "commentCount": 0,                 // 评论数
      "favoriteCount": 0,                // 收藏数
      "shareCount": 0,                   // 分享数
      "sourcePlatform": "string",        // 视频来源平台
      "thumbnailUrl": "string",          // 缩略图URL
      "filePath": "string",              // 本地文件路径(上传视频)
      "fileSize": 0,                     // 文件大小(字节)
      "videoFormat": "string",           // 视频格式
      "analysisStatus": "pending",       // 分析状态: pending/processing/completed/failed
      "status": 1                        // 业务状态 0无效 1有效
    }
  ]
}
```

**响应参数 (RListIdVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": [
    {
      "id": 1
    },
    {
      "id": 2
    }
  ],
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 3.1.2 删除视频素材

**接口地址**: `POST /reslibrary/video/delete`

**接口描述**: 传入包装对象，其中 ids 字段为ID列表，最多20个

**请求体 (TResBatchDeleteDTO)**:
```json
{
  "ids": [1, 2, 3]  // 最多20个
}
```

**响应参数 (RBoolean)**:
```json
{
  "code": 0,
  "success": true,
  "data": true,
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 3.1.3 更新视频素材

**接口地址**: `POST /reslibrary/video/update`

**接口描述**: 传入包装对象，其中 videos 字段为视频列表，最多20个

**请求体 (TResVideoBatchUpdate)**:
```json
{
  "videos": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "videoUrl": "string",
      "videoTitle": "string",
      "videoDescription": "string",
      // ... 其他字段同创建接口
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.1.4 分页查询视频素材

**接口地址**: `GET /reslibrary/video/list`

**接口描述**: 传入查询条件，一页最多返回100条（包含标签列表）

**请求参数** (所有参数均为可选):
- `videoTitle` (string): 视频标题（模糊查询）
- `videoDescription` (string): 视频描述（模糊查询）
- `authorName` (string): 作者名称（模糊查询）
- `sourcePlatform` (string): 视频来源平台
- `analysisStatus` (string): 分析状态（pending/processing/completed/failed）
- `uploadStartDate` (datetime): 上传开始日期（范围查询-下限，查询此日期及之后的数据）
- `uploadEndDate` (datetime): 上传结束日期（范围查询-上限，查询此日期及之前的数据）
- `tagIds` (array[integer]): 标签ID列表（通过标签筛选视频，支持多个标签的 AND 查询）
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResVideoVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "videoUrl": "string",
        "videoTitle": "string",
        "videoDescription": "string",
        "authorName": "string",
        "authorFollowers": 0,
        "duration": 0,
        "uploadDate": "2025-01-01T00:00:00Z",
        "viewCount": 0,
        "likeCount": 0,
        "commentCount": 0,
        "favoriteCount": 0,
        "shareCount": 0,
        "sourcePlatform": "string",
        "thumbnailUrl": "string",
        "filePath": "string",
        "fileSize": 0,
        "videoFormat": "string",
        "analysisStatus": "pending",
        "tagList": [
          {
            "tagId": 1,
            "tagName": "标签1"
          }
        ]
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 3.2 脚本素材库

### 3.2.1 创建脚本素材

**接口地址**: `POST /reslibrary/script/create`

**接口描述**: 传入包装对象，其中 scripts 字段为脚本列表，最多20个

**请求体 (TResScriptBatchCreate)**:
```json
{
  "scripts": [  // 最多20个
    {
      "scriptTitle": "string",        // 脚本标题
      "scriptDescription": "string",  // 脚本描述
      "scriptContent": "string",      // 脚本内容
      "wordCount": 0,                 // 脚本字数
      "duration": 0,                  // 脚本时长（秒）
      "usageCount": 0,                // 脚本的使用次数
      "status": 1                     // 业务状态 0无效 1有效
    }
  ]
}
```

**响应参数**: 同 3.1.1（RListIdVO）

**响应状态码**: 同 1.1.1

---

### 3.2.2 删除脚本素材

**接口地址**: `POST /reslibrary/script/delete`

**请求体**: 同 3.1.2（TResBatchDeleteDTO）

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.2.3 更新脚本素材

**接口地址**: `POST /reslibrary/script/update`

**请求体 (TResScriptBatchUpdate)**:
```json
{
  "scripts": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "scriptTitle": "string",
      "scriptDescription": "string",
      // ... 其他字段同创建接口
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.2.4 分页查询脚本素材

**接口地址**: `GET /reslibrary/script/list`

**接口描述**: 传入查询条件，一页最多返回100条（包含标签列表）

**请求参数** (所有参数均为可选):
- `scriptTitle` (string): 脚本标题（模糊查询）
- `scriptDescription` (string): 脚本描述（模糊查询）
- `scriptContent` (string): 脚本内容（模糊查询）
- `minWordCount` (integer): 最小字数（范围查询-下限）
- `maxWordCount` (integer): 最大字数（范围查询-上限）
- `minDuration` (integer): 最小时长-秒（范围查询-下限）
- `maxDuration` (integer): 最大时长-秒（范围查询-上限）
- `status` (integer): 业务状态 0无效 1有效
- `tagIds` (array[integer]): 标签ID列表（AND查询）
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResScriptVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "scriptTitle": "string",
        "scriptDescription": "string",
        "scriptContent": "string",
        "wordCount": 0,
        "duration": 0,
        "usageCount": 0,
        "tagList": [
          {
            "tagId": 1,
            "tagName": "标签1"
          }
        ]
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 3.3 商品素材库

### 3.3.1 创建商品素材

**接口地址**: `POST /reslibrary/product/create`

**接口描述**: 传入包装对象，其中 products 字段为商品列表，最多20个

**请求体 (TResProductBatchCreate)**:
```json
{
  "products": [  // 最多20个
    {
      "productId": 0,                   // 业务上的 product_id
      "productName": "string",          // 商品名称
      "productCategory": "string",      // 商品类别
      "productDescription": "string",   // 商品描述
      "productAdvantage": "string",     // 产品核心优势
      "productFeatures": "[\"特点1\",\"特点2\"]",  // 商品特点列表（JSON数组格式）
      "targetAudience": "string",       // 目标受众
      "priceRange": "string",           // 价格区间
      "price": 0,                       // 素材价格信息
      "sales": 0,                       // 销量数据
      "review": 0,                      // 用户评价数量
      "brandName": "string",            // 品牌名称
      "productUrl": "string",           // 商品链接
      "imageUrls": "[\"https://example.com/image1.jpg\"]",  // 商品图片URL列表（JSON数组）
      "sellingPoints": "[\"卖点1\",\"卖点2\"]",  // 卖点列表（JSON数组）
      "usageScenarios": "[\"场景1\",\"场景2\"]",  // 使用场景（JSON数组）
      "remark": "string",               // 备注
      "status": 1                       // 业务状态 0无效 1有效
    }
  ]
}
```

**响应参数**: 同 3.1.1（RListIdVO）

**响应状态码**: 同 1.1.1

---

### 3.3.2 删除商品素材

**接口地址**: `POST /reslibrary/product/delete`

**请求体**: 同 3.1.2（TResBatchDeleteDTO）

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.3.3 更新商品素材

**接口地址**: `POST /reslibrary/product/update`

**请求体 (TResProductBatchUpdate)**:
```json
{
  "products": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "productId": 0,
      // ... 其他字段同创建接口
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.3.4 分页查询商品素材

**接口地址**: `GET /reslibrary/product/list`

**接口描述**: 传入查询条件，一页最多返回100条（包含标签列表）

**请求参数** (所有参数均为可选):
- `productId` (integer): 业务上的 product_id
- `productName` (string): 商品名称（模糊查询）
- `productCategory` (string): 商品类别（模糊查询）
- `productDescription` (string): 商品描述（模糊查询）
- `brandName` (string): 品牌名称（模糊查询）
- `priceRange` (string): 价格区间（模糊查询）
- `minPrice` (integer): 最小价格（范围查询-下限）
- `maxPrice` (integer): 最大价格（范围查询-上限）
- `status` (integer): 业务状态 0无效 1有效
- `tagIds` (array[integer]): 标签ID列表（AND查询）
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResProductVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "productId": 0,
        "productName": "string",
        "productCategory": "string",
        "productDescription": "string",
        "productAdvantage": "string",
        "productFeatures": "[\"特点1\",\"特点2\",\"特点3\"]",
        "targetAudience": "string",
        "priceRange": "string",
        "price": 0,
        "sales": 0,
        "review": 0,
        "brandName": "string",
        "productUrl": "string",
        "imageUrls": "[\"https://example.com/image1.jpg\",\"https://example.com/image2.jpg\"]",
        "sellingPoints": "[\"卖点1\",\"卖点2\",\"卖点3\"]",
        "usageScenarios": "[\"场景1\",\"场景2\",\"场景3\"]",
        "remark": "string",
        "nickName": "string",
        "tagList": [
          {
            "tagId": 1,
            "tagName": "标签1"
          }
        ]
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 3.4 素材库标签

### 3.4.1 创建标签

**接口地址**: `POST /reslibrary/tag/create`

**接口描述**: 传入包装对象，其中 tags 字段为标签列表，最多20个

**请求体 (TResTagBatchCreate)**:
```json
{
  "tags": [  // 最多20个
    {
      "tagName": "string",           // 标签名称
      "tagCategoryId": 0,            // 标签分类ID
      "tagColor": "string",          // 标签颜色
      "remark": "string",            // 备注
      "status": 1                    // 业务状态(0-无效,1-有效)
    }
  ]
}
```

**响应参数**: 同 3.1.1（RListIdVO）

**响应状态码**: 同 1.1.1

---

### 3.4.2 删除标签

**接口地址**: `POST /reslibrary/tag/delete`

**请求体**: 同 3.1.2（TResBatchDeleteDTO）

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.4.3 更新标签

**接口地址**: `POST /reslibrary/tag/update`

**请求体 (TResTagBatchUpdate)**:
```json
{
  "tags": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "tagName": "string",
      "tagCategoryId": 0,
      "tagColor": "string",
      "remark": "string",
      "status": 1
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.4.4 分页查询标签

**接口地址**: `GET /reslibrary/tag/list`

**接口描述**: 传入查询条件，一页最多返回100条

**请求参数** (所有参数均为可选):
- `tagName` (string): 标签名称（模糊查询）
- `tagCategoryId` (integer): 标签分类ID
- `tagColor` (string): 标签颜色
- `isSystem` (integer): 是否系统标签(0-否,1-是)
- `status` (integer, default=1): 业务状态(0-无效,1-有效)
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResTag)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "tagName": "string",
        "tagCategoryId": 0,
        "tagColor": "string",
        "usageCount": 0,
        "isSystem": 0
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 3.5 素材库标签分类

### 3.5.1 创建标签分类

**接口地址**: `POST /reslibrary/tag_category/create`

**接口描述**: 传入包装对象，其中 tagCategories 字段为标签分类列表，最多20个

**请求体 (TResTagCategoryBatchCreate)**:
```json
{
  "tagCategories": [  // 最多20个
    {
      "tagCategoryName": "string",   // 标签类别名称
      "remark": "string",            // 备注
      "status": 1                    // 业务状态(0-无效,1-有效)
    }
  ]
}
```

**响应参数**: 同 3.1.1（RListIdVO）

**响应状态码**: 同 1.1.1

---

### 3.5.2 删除标签分类

**接口地址**: `POST /reslibrary/tag_category/delete`

**请求体**: 同 3.1.2（TResBatchDeleteDTO）

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.5.3 更新标签分类

**接口地址**: `POST /reslibrary/tag_category/update`

**请求体 (TResTagCategoryBatchUpdate)**:
```json
{
  "tagCategories": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "tagCategoryName": "string",
      "remark": "string",
      "status": 1
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.5.4 分页查询标签分类

**接口地址**: `GET /reslibrary/tag_category/list`

**接口描述**: 传入查询条件，一页最多返回100条

**请求参数** (所有参数均为可选):
- `tagCategoryName` (string): 标签类别名称（模糊查询）
- `isSystem` (integer): 是否系统标签(0-否,1-是)
- `status` (integer, default=1): 业务状态(0-无效,1-有效)
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResTagCategory)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "tagCategoryName": "string",
        "remark": "string",
        "isSystem": 0
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 3.6 素材库实体标签关系

### 3.6.1 创建实体标签关系

**接口地址**: `POST /reslibrary/entity_tag/create`

**接口描述**: 传入包装对象，其中 entityTags 字段为实体标签关系列表，最多20个

**请求体 (TResEntityTagBatchCreate)**:
```json
{
  "entityTags": [  // 最多20个
    {
      "resourceId": 0,                // 各素材库主表中的自增 ID
      "resourceType": "video",        // 必填 - 资源类型: video/product/script
      "tagId": 0,                     // 标签ID
      "status": 1                     // 业务状态 0无效 1有效
    }
  ]
}
```

**响应参数**: 同 3.1.1（RListIdVO）

**响应状态码**: 同 1.1.1

---

### 3.6.2 删除实体标签关系

**接口地址**: `POST /reslibrary/entity_tag/delete`

**请求体**: 同 3.1.2（TResBatchDeleteDTO）

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.6.3 更新实体标签关系

**接口地址**: `POST /reslibrary/entity_tag/update`

**请求体 (TResEntityTagBatchUpdate)**:
```json
{
  "entityTags": [  // 最多20个
    {
      "id": 0,  // 必填 - 主键ID
      "resourceId": 0,
      "resourceType": "video",
      "tagId": 0,
      "status": 1
    }
  ]
}
```

**响应参数**: 同 3.1.2（RBoolean）

**响应状态码**: 同 1.1.1

---

### 3.6.4 分页查询实体标签关系

**接口地址**: `GET /reslibrary/entity_tag/list`

**接口描述**: 传入查询条件，一页最多返回100条

**请求参数** (所有参数均为可选):
- `resourceId` (integer): 各素材库主表中的自增 ID
- `resourceType` (string): 资源类型（video/product/script）
- `tagId` (integer): 标签ID
- `status` (integer, default=1): 业务状态 0无效 1有效
- `pageNo` (integer, default=1): 当前页
- `pageSize` (integer, default=10): 每页数量

**响应参数 (RIPageTResEntityTag)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "createTime": "2025-01-01T00:00:00Z",
        "updateTime": "2025-01-01T00:00:00Z",
        "status": 1,
        "resourceId": 0,
        "resourceType": "video",
        "tagId": 0,
        "tagName": "string"
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

# 4. 用户信息模块

## 4.1 业务表 用户支付记录

### 4.1.1 用户支付记录详情

**接口地址**: `GET /user/pay/order/detail`

**接口描述**: 传入 tUserPayOrder id

**请求参数**:
- `id` (必填, integer): 支付记录ID

**响应参数 (RTUserPayOrder)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,
    "payType": "string",            // 充值支付类型(paypal | oceanpayment)
    "payId": "string",              // 第三方系统支付ID
    "subscribeId": "string",        // 用户订阅id
    "currencyCode": "string",       // 交易币种
    "amount": 0,                    // 交易金额
    "payStatus": "string",          // 支付状态
    "billingCountry": "string",     // 用户账单国家
    "billingState": "string",       // 用户账单州
    "paymentCountry": "string"      // 用户IP所在国家
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 4.1.2 用户支付记录列表

**接口地址**: `GET /user/pay/order/page`

**接口描述**: 传入 tUserPayOrder

**请求参数** (所有参数均为可选):
- `payType` (string): 充值支付类型(paypal | oceanpayment)
- `payId` (string): 第三方系统支付ID
- `subscribeId` (string): 用户订阅id
- `currencyCode` (string): 交易币种
- `amount` (number): 交易金额
- `payStatus` (string): 支付状态
- `billingCountry` (string): 用户账单国家
- `billingState` (string): 用户账单州
- `paymentCountry` (string): 用户IP所在国家
- `id` (integer): 主键
- `current` (integer): 当前页
- `size` (integer): 每页的数量
- `ascs` (string): 升序字段
- `descs` (string): 降序字段

**响应参数 (RIPageTUserPayOrderVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "payType": "string",
        "payId": "string",
        "subscribeId": "string",
        "currencyCode": "string",
        "amount": 0,
        "payStatus": "string",
        "billingCountry": "string",
        "billingState": "string",
        "paymentCountry": "string"
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

## 4.2 业务表 用户积分消费记录表

### 4.2.1 用户积分消耗记录详情

**接口地址**: `GET /user/credits/transaction/detail`

**接口描述**: 传入 tUserCreditsTransaction id

**请求参数**:
- `id` (必填, integer): 积分消费记录ID

**响应参数 (RTUserCreditsTransaction)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "id": 0,
    "accountId": 0,                  // 积分账户ID
    "accountDetailId": 0,            // 积分账户明细ID
    "operationSourceId": 0,          // 操作来源ID
    "operationSourceName": "string", // 操作来源名称
    "costSourceId": 0,               // 消费来源ID(通过此id可追溯退款)
    "costId": 0,                     // 消耗点价格ID
    "costType": "string",            // 消耗点用途类型(例如：ai-chat,ai-gen-image,ai-gen-video)
    "amount": 0,                     // 消耗积分金额
    "balance": 0,                    // 积分账户本次余额
    "currentPlanRoleId": 0,          // 消费时套餐角色id
    "payType": "string",             // 充值支付类型
    "payOrderId": 0,                 // 充值订单号
    "settlementType": "string"       // 交易结算类型 (值充/消费/退款)
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 4.2.2 用户积分消耗记录列表

**接口地址**: `GET /user/credits/transaction/page`

**接口描述**: 传入 tUserCreditsTransaction

**请求参数** (所有参数均为可选):
- `accountId` (integer): 积分账户ID
- `accountDetailId` (integer): 积分账户明细ID
- `operationSourceId` (integer): 操作来源ID
- `operationSourceName` (string): 操作来源名称
- `costSourceId` (integer): 消费来源ID(通过此id可追溯退款)
- `costId` (integer): 消耗点价格ID
- `costType` (string): 消耗点用途类型(例如：ai-chat,ai-gen-image,ai-gen-video)
- `amount` (number): 消耗积分金额
- `balance` (number): 积分账户本次余额
- `currentPlanRoleId` (integer): 消费时套餐角色id
- `payType` (string): 充值支付类型
- `payOrderId` (integer): 充值订单号
- `settlementType` (string): 交易结算类型 (值充/消费/退款)
- `id` (integer): 主键
- `current` (integer): 当前页
- `size` (integer): 每页的数量
- `ascs` (string): 升序字段
- `descs` (string): 降序字段

**响应参数 (RIPageTUserCreditsTransactionVO)**:
```json
{
  "code": 0,
  "success": true,
  "data": {
    "current": 1,
    "pages": 1,
    "total": 100,
    "size": 10,
    "records": [
      {
        "id": 0,
        "accountId": 0,
        "accountDetailId": 0,
        "operationSourceId": 0,
        "operationSourceName": "string",
        "costSourceId": 0,
        "costId": 0,
        "costType": "string",
        "amount": 0,
        "balance": 0,
        "currentPlanRoleId": 0,
        "payType": "string",
        "payOrderId": 0,
        "settlementType": "string"
      }
    ]
  },
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

### 4.2.3 扣费（用户积分消费）

**接口地址**: `POST /user/credits/transaction/addConsume`

**接口描述**: 传入 creditsConsumeDTO

**请求体 (CreditsConsumeDTO)**:
```json
{
  "operationSourceId": 0,         // 操作来源ID
  "operationSourceName": "string", // 操作来源名称
  "costSourceId": 0,              // 消费来源ID(通过此id可追溯退款)
  "consumeType": "string",        // 消费类型
  "costPriceCode": "MAIN_VIDEO_ANALYSIS",  // 消耗点价格编码
  "calcQuantity": 0,              // 计算总数
  "calcCount": 0                  // 计算次数
}
```

**costPriceCode 可用值**:
- `MAIN_VIDEO_ANALYSIS` - 视频分析
- `MAIN_SCRIPT_IMITATION` - 脚本模仿
- `MAIN_DEPTH_CHAT_INQUIRY` - 深度聊天查询
- `PROHIBITED_WORDS_INSPECT` - 违禁词检测

**响应参数 (RObject)**:
```json
{
  "code": 0,
  "success": true,
  "data": {},
  "msg": "string"
}
```

**响应状态码**: 同 1.1.1

---

# 5. 工作台模块

**说明**: 该模块暂无接口定义

---

# 6. 系统模块

**说明**: 该模块暂无接口定义

---

## 附录

### 通用响应结构

所有接口都遵循统一的响应结构：

```json
{
  "code": 0,           // 状态码
  "success": true,     // 是否成功
  "data": {},          // 承载数据
  "msg": "string"      // 返回消息
}
```

### 通用响应状态码

- `200 OK`: 请求成功
- `400 Bad Request`: 请求参数错误
- `401 Unauthorized`: 未授权或 token 失效
- `500 Internal Server Error`: 服务器内部错误

### 分页查询通用参数

大部分列表接口都支持以下分页参数：
- `current` / `pageNo` (integer, default=1): 当前页码
- `size` / `pageSize` (integer, default=10): 每页数量
- `ascs` (string): 升序排序字段
- `descs` (string): 降序排序字段

### 批量操作限制

所有批量创建、更新、删除接口都有以下限制：
- 单次最多操作 20 条记录
- 超过限制需要分批调用

### 日期时间格式

所有日期时间字段都使用 ISO 8601 格式：
- 格式：`YYYY-MM-DDTHH:mm:ss.SSSZ`
- 示例：`2025-01-01T00:00:00Z`

---

**文档生成时间**: 2025-10-17  
**文档版本**: 1.0  
**Copyright © 2025 Creatop All Rights Reserved**

