const RANDOM_MULTIPLIER = 0x015a4e35;
const RANDOM_INCREMENT = 1;
/** 编码类的错误码 */
export enum EnumSimpleCodeError {
    /** 表示检查通过 */
    OK = 0,
    /** Seed不是整数 */
    SEED_NOT_INTEGER = 1,
    /** Data不是Buffer对象 */
    DATA_NOT_BUFFER = 2,
    /** Data的长度，小于指定的长度 */
    DATA_SIZE_TOO_LOW = 3,
}

/**
 * 为了兼容历史版本，保留拼写错误的枚举名
 * - 必须用 defineProperty 定义为不可枚举，否则会被 EnumUtils.getEnumKeys/getEnumValues 当成一个新的成员
 */
Object.defineProperty(EnumSimpleCodeError, 'DATA_SIZE_TO_LOW', {
    value: EnumSimpleCodeError.DATA_SIZE_TOO_LOW,
    enumerable: false,
    writable: false,
    configurable: false,
});

/**
 * 简单编码的种子
 */
export interface ISimpleCodeSeed {
    /** 返回处理结果 code==0表示成功，其它值表示失败 */
    code: EnumSimpleCodeError;
    /**
     * 编码/解码使用的种子
     * - 注意：种子只有低 8 位有效，内部会做 (seed & 0x7fffffff) % 256
     * - EncodePackage 时，包内实际写入的是 seed % 256，这里返回的是调用方传入的原值
     */
    seed?: number;
    /** data表示编码/解码后的数据 */
    data?: Buffer;
}

/** 种子有效位：只有低 8 位参与运算 */
const SEED_MASK = 0xff;

/**
 * 一个简单的编解码类
 * 通过一次线性同余随机数列对数据进行位移编码
 * - 注意：这不是加密算法！种子只有 256 种可能，请不要用于安全场景
 * - 主要用于防止内容被直接肉眼读取（例如配置文件中的密码字段）
 */
export class SimpleCode {
    /** 当前的种子 */
    private m_seed = 1;
    /** 修改值 */
    private m_fix = 1;
    /**
     * 数据编码
     * @param paramSeed 编码种子，只有低 8 位有效
     * @param paramData 要编码的数据
     * @return 返回处理结果，code==0表示成功，其它值表示失败， seed表示编码的种子， data表示编码后的数据
     */
    public Encode(paramSeed: number, paramData: Buffer): ISimpleCodeSeed {
        const r = SimpleCode.__checkParam(paramSeed, paramData, 0);
        if (r !== EnumSimpleCodeError.OK) {
            return { code: r };
        }
        this.initSeed(paramSeed);

        const nCnt = paramData.length;
        const bRet = Buffer.alloc(nCnt);
        for (let i = 0; i < nCnt; i++) {
            const rr = this.__Rand() % 256;
            bRet.writeUInt8((paramData.readUInt8(i) + rr) % 256, i);
        }
        return { code: EnumSimpleCodeError.OK, seed: paramSeed, data: bRet };
    }
    /**
     * 检查参数
     * 返回结果：
     *      - 0 表示检查通过
     *      - 1 paramSeed不是整数
     *      - 2 paramData不是Buffer对象
     *      - 3 paramData的长度，小于指定的最小长度
     * @param paramSeed 种子
     * @param paramData 数据
     * @param paramMinLength 数据最小长度
     * @return 检查结果
     */
    private static __checkParam(paramSeed: number, paramData: Buffer, paramMinLength = 0): EnumSimpleCodeError {
        if (!Number.isInteger(paramSeed)) {
            // 如果不是整数
            return EnumSimpleCodeError.SEED_NOT_INTEGER;
        }
        if (!Buffer.isBuffer(paramData)) {
            // 如果不是buffer
            return EnumSimpleCodeError.DATA_NOT_BUFFER;
        }
        if (paramData.length < paramMinLength) {
            // 如果长度不足最小长度
            return EnumSimpleCodeError.DATA_SIZE_TOO_LOW;
        }
        return EnumSimpleCodeError.OK;
    }
    /**
     * 用种子初始化随机数列
     * - 种子按无符号处理，负数也能得到稳定的结果
     * @param paramSeed 种子
     */
    private initSeed(paramSeed: number): void {
        const s = paramSeed & 0x7fffffff;
        this.m_seed = s % (SEED_MASK + 1);
        this.m_fix = this.m_seed;
    }
    /**
     * 生成随机数（线性同余）
     * - 注意：这里的乘法中间结果会超过 2^53，JS 会按双精度四舍五入，但结果是确定性的
     * - 为了与历史版本编码出来的数据保持兼容，这里刻意保留原来的写法，请勿改动
     * @return 生成的随机整数
     */
    private __Rand(): number {
        const m = RANDOM_MULTIPLIER * this.m_seed + RANDOM_INCREMENT + this.m_fix;

        this.m_seed = m & 0x7fffffff;
        this.m_fix = (this.m_fix + 1) % 0x7fffffff;
        return this.m_seed;
    }
    /**
     * 数据解码
     * @param paramSeed 初始种子，只有低 8 位有效
     * @param paramData 编码后的数据
     * @return 返回处理结果，code==0表示成功，其它值表示失败， seed表示解码的种子， data表示解码后的数据
     */
    public Decode(paramSeed: number, paramData: Buffer): ISimpleCodeSeed {
        const r = SimpleCode.__checkParam(paramSeed, paramData, 0);
        if (r !== EnumSimpleCodeError.OK) {
            return { code: r };
        }

        this.initSeed(paramSeed);

        const nCnt = paramData.length;
        const bRet = Buffer.alloc(nCnt);

        for (let i = 0; i < nCnt; i++) {
            const rr = this.__Rand() % 256;
            let mm = paramData.readUInt8(i) - rr;
            if (mm < 0) mm = (mm + 256) % 256;
            bRet.writeUInt8(mm, i);
        }
        return { code: EnumSimpleCodeError.OK, seed: paramSeed, data: bRet };
    }
    /**
     * 生成含种子的编码包
     * - 包的第0个字节是实际使用的种子（paramSeed % 256），后面是编码后的数据
     * @param paramSeed 初始种子，只有低 8 位有效
     * @param paramData 要编码的数据
     * @return 返回处理结果，code==0表示成功，其它值表示失败， seed 为调用方传入的种子， data 为"种子+编码数据"
     */
    public EncodePackage(paramSeed: number, paramData: Buffer): ISimpleCodeSeed {
        const r = SimpleCode.__checkParam(paramSeed, paramData, 0);
        if (r !== EnumSimpleCodeError.OK) {
            return { code: r };
        }

        this.initSeed(paramSeed);

        const nCnt = paramData.length;
        const bRet = Buffer.alloc(nCnt + 1);
        bRet.writeUInt8(this.m_seed, 0);
        for (let i = 0; i < nCnt; i++) {
            const rr = this.__Rand() % 256;
            bRet.writeUInt8((paramData.readUInt8(i) + rr) % 256, i + 1);
        }
        return { code: EnumSimpleCodeError.OK, seed: paramSeed, data: bRet };
    }
    /**
     * 数据解码包（含种子的包）
     * @param paramData 经 EncodePackage 编码的数据，长度必须大于0（第0字节是种子）
     * @return 返回处理结果，code==0表示成功，其它值表示失败， seed 为包内取出的种子， data 表示解码后的数据
     */
    public DecodePackage(paramData: Buffer): ISimpleCodeSeed {
        const r = SimpleCode.__checkParam(0, paramData, 1);
        if (r !== EnumSimpleCodeError.OK) {
            return { code: r };
        }
        const seed = paramData.readUInt8(0);
        this.m_seed = seed;
        this.m_fix = this.m_seed;

        const nCnt = paramData.length - 1;
        const bRet = Buffer.alloc(nCnt);
        for (let i = 0; i < nCnt; i++) {
            const rr = this.__Rand() % 256;
            let mm = paramData.readUInt8(i + 1) - rr;
            if (mm < 0) mm = (mm + 256) % 256;
            bRet.writeUInt8(mm, i);
        }
        return { code: EnumSimpleCodeError.OK, seed, data: bRet };
    }
}
