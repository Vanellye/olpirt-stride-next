package native

/*
#cgo CXXFLAGS: -std=c++11 -I../../canis/include
#cgo LDFLAGS: -lstdc++
#include <stdlib.h>

int canis_native_companion_count(void);
int canis_native_companion_field(int index, int field, char *output, int capacity);
int canis_native_interact(const char *id, const char *message, char *output, int capacity);
void canis_native_set_provider_consent(int approved);
void canis_native_set_memory_consent(int approved);
*/
import "C"

import (
	"errors"
	"unsafe"
)

type Companion struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Archetype   string `json:"archetype"`
	Home        string `json:"home"`
	Personality string `json:"personality"`
}

func readField(index int, field int) (string, error) {
	buffer := make([]byte, 2048)
	result := C.canis_native_companion_field(
		C.int(index),
		C.int(field),
		(*C.char)(unsafe.Pointer(&buffer[0])),
		C.int(len(buffer)),
	)
	if result != 1 {
		return "", errors.New("native companion field unavailable")
	}
	return C.GoString((*C.char)(unsafe.Pointer(&buffer[0]))), nil
}

func ListCompanions() ([]Companion, error) {
	count := int(C.canis_native_companion_count())
	if count < 0 || count > 10000 {
		return nil, errors.New("invalid native companion count")
	}

	companions := make([]Companion, 0, count)

	for i := 0; i < count; i++ {
		var item Companion
		fields := []*string{
			&item.ID,
			&item.Name,
			&item.Archetype,
			&item.Home,
			&item.Personality,
		}

		for field := range fields {
			value, err := readField(i, field)
			if err != nil {
				return nil, err
			}
			*fields[field] = value
		}

		companions = append(companions, item)
	}

	return companions, nil
}

func Interact(id string, message string) (string, error) {
	cID := C.CString(id)
	cMessage := C.CString(message)
	defer C.free(unsafe.Pointer(cID))
	defer C.free(unsafe.Pointer(cMessage))

	buffer := make([]byte, 8192)
	result := C.canis_native_interact(
		cID,
		cMessage,
		(*C.char)(unsafe.Pointer(&buffer[0])),
		C.int(len(buffer)),
	)

	if result == -1 {
		return "", errors.New("companion not found")
	}
	if result != 1 {
		return "", errors.New("native interaction failed or response exceeded buffer")
	}

	return C.GoString((*C.char)(unsafe.Pointer(&buffer[0]))), nil
}

func SetProviderConsent(approved bool) {
	value := C.int(0)
	if approved {
		value = 1
	}
	C.canis_native_set_provider_consent(value)
}

func SetMemoryConsent(approved bool) {
	value := C.int(0)
	if approved {
		value = 1
	}
	C.canis_native_set_memory_consent(value)
}
