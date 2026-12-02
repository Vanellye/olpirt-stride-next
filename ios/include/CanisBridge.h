#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN
@interface CanisBridge : NSObject
+ (BOOL)validateObservation:(BOOL)valid timestampMilliseconds:(int64_t)timestampMs;
+ (NSString *)engineVersion;
+ (NSUInteger)hardwareTargetCount;
+ (nullable NSString *)hardwareTargetIdAtIndex:(NSUInteger)index;
+ (nullable NSString *)hardwareTargetNameAtIndex:(NSUInteger)index;
+ (BOOL)hardwareTargetIsPhysicalAtIndex:(NSUInteger)index;
+ (BOOL)hardwareTargetIsQuantumCapableAtIndex:(NSUInteger)index;
+ (NSUInteger)hardwareExecutionGateForTargetAtIndex:(NSUInteger)index
                                           enabled:(BOOL)enabled
                                endpointConfigured:(BOOL)endpointConfigured
                                   firmwareVerified:(BOOL)firmwareVerified
                                calibrationVerified:(BOOL)calibrationVerified
                                interlocksVerified:(BOOL)interlocksVerified
                                  operatorApproved:(BOOL)operatorApproved;
@end
NS_ASSUME_NONNULL_END
