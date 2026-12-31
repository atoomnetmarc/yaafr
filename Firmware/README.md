# Yaafr firmware

This firmware rescues AVR devices with wrong fuse bits or lock bits. It runs on the ATmega328P of the Yaafr board.

It works in the [simulator](../Simulator/README.md) for all 117 devices that the command `device` lists. The [device tables](../DEVICES.md) show which devices are tested on hardware.

![Terminal with the commands detect, repair and read flash](../img/firmware-repair.png)

The RESET pin of this ATtiny85 is off, so an ISP programmer cannot use the device. `repair` changes only that fuse bit. The program is still in the flash: `48 65 6C 6C 6F` is "Hello".

# Install

1. Install PlatformIO.
2. Run `pio run` in this directory. PlatformIO downloads the libraries. The output shows where `firmware.hex` is.
3. Write `firmware.hex` to the ATmega328P with an ISP programmer. The firmware works with the factory default fuse bits of the ATmega328P. It uses the internal oscillator.

# Rescue without a computer

1. Put switch SW5 in the HVPP position, for all devices.
2. Put the device in its socket.
3. Choose with SW2 if the firmware can erase the device. Erasing destroys the program in the device.
4. Push START.

The firmware finds the device, and writes its default fuse bits. It only erases a locked device, because lock bits prevent a change of the fuse bits.

| LEDs          | Meaning                                                             |
| ------------- | ------------------------------------------------------------------- |
| Green on      | The device has its default fuse bits                                |
| Green flashes | The device is locked. Allow an erase with SW2, and push START       |
| Red on        | There is no known device                                            |
| Red flashes   | The firmware cannot erase the device, or cannot write the fuse bits |

The serial port shows the details, at 38400 baud, 8 data bits, no parity and 1 stop bit. The firmware also counts the rescued devices, and keeps the number in the EEPROM.

# Commands

Connect a terminal and switch the power on. The terminal keeps RXD high, and the firmware then waits for commands. It does not rescue a device by itself.

START rescues the device, also with a terminal. The firmware waits for commands after that.

Remove the device from its socket before you connect an ISP programmer to the board. The programmer resets the firmware in the same way as START.

| Command                       | Action                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `help`                        | Show the commands                                                                              |
| `detect`                      | Show the device, its fuse bits, its lock bits and a diagnosis. This does not change the device |
| `rescue`                      | Do the same as without a terminal                                                              |
| `repair`                      | Change only the fuse bits that switch ISP off. The program and the other fuse bits stay        |
| `fuses`                       | Show the fuse bits                                                                             |
| `fuses default`               | Write the default fuse bits                                                                    |
| `fuses low [high [extended]]` | Write these fuse bytes, for example `fuses 62 DF FF`. Give all fuse bytes that the device has  |
| `lock byte`                   | Write the lock bits, for example `lock FC`                                                     |
| `erase`                       | Erase the device. SW2 must allow this                                                          |
| `read flash 0100`             | Show 16 bytes of the flash from address 0100. `eeprom` instead of `flash` shows the EEPROM     |
| `write flash 0100 12 34`      | Write 1 - 8 bytes to the flash or the `eeprom`, from address 0100                              |
| `hex flash`                   | Write an Intel HEX file to the flash or the `eeprom`                                           |
| `device`                      | List the supported devices                                                                     |
| `device name`                 | Choose a device with a broken signature, for example `device ATtiny85`                         |
| `device auto`                 | Use the signature again                                                                        |

The diagnosis tells why a device does not answer on ISP: the RESET pin is off, debugWIRE is on, ISP is off, or the device needs an external clock. `repair` does not change the clock, because a device with a crystal works in its own circuit. Use `rescue` to select the default clock. A locked device also needs `rescue`.

All bytes are hexadecimal. A programmed bit is 0.

Addresses count bytes, also in the flash. Use `erase` before you write a memory that is not empty: writing can only change a 1 to a 0. The firmware reads back what it writes, and reports an error. A locked device needs `erase` too.

After `device name`, the firmware does not check which device is in the socket. A wrong choice can write wrong fuse bits.

# Write a program

1. Switch XON/XOFF flow control on in the terminal, for example `picocom -b 38400 -f x /dev/ttyUSB0`. Without flow control, characters can get lost.
2. Run `erase`, and then `hex flash`.
3. Paste the Intel HEX file. The firmware answers each line with `.`, or with `!` for an error.
4. The command ends after the last line of the file, and shows the result. Ctrl-C stops it.

Use `hex eeprom` for an EEPROM file.

# Use avrdude

The firmware recognizes [avrdude](https://github.com/avrdudes/avrdude) on the same serial port. Close the terminal first. The programmer depends on the device:

| Device                                                                                    | Programmer      |
| ----------------------------------------------------------------------------------------- | --------------- |
| AT90S2323, AT90S2343, ATtiny12/13/15/22, ATtiny24/44/84, ATtiny25/45/85 and ATtiny441/841 | `-c stk500hvsp` |
| The other devices                                                                         | `-c stk500pp`   |

Always give the speed with `-b 38400`. For example, make a backup of the flash, write a program, or read the calibration byte:

```
avrdude -c stk500pp -b 38400 -P /dev/ttyUSB0 -p m328p -U flash:r:backup.hex:i
avrdude -c stk500pp -b 38400 -P /dev/ttyUSB0 -p m328p -U flash:w:firmware.hex:i
avrdude -c stk500hvsp -b 38400 -P /dev/ttyUSB0 -p t85 -U calibration:r:-:h
```

- SW2 in the PRESERVE position protects the flash and the EEPROM: avrdude cannot erase or write them, and reports `command failed`. It can still read them, and write the fuse bits and the lock bits. In a terminal, SW2 only prevents an erase.
- avrdude cannot read the flash and the EEPROM of a device with both lock bits programmed. It reports `command failed`.
- avrdude 8.3 and older cannot write the flash of a device with pages of 256 bytes, for example the ATmega1284P and the ATmega2560. Use a newer version, or `hex flash` in a terminal.
- avrdude 8.3 does not know the ATmega323 and the ATmega32U6.
- After `device name`, the firmware also ignores the signature for avrdude. avrdude itself then needs `-F`.
- The firmware switches the device off when avrdude is ready, or silent for 2 seconds. The next command switches it on again.
